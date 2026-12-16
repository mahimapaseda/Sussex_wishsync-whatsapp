/**
 * Release smoke test.
 *
 * Boots WishSync against a COPY of a client data folder and loads the dashboard in a real browser.
 * Fails on any script error or if the dashboard is still showing "Loading..." after a few seconds.
 *
 * Safe by design:
 *  - only settings.json, sent_log.json and assets are copied (never the Google token or WhatsApp session)
 *  - the server runs in WISHSYNC_SAFE_MODE: no WhatsApp, no scheduler, no updater check
 *  - APPDATA is redirected to a temporary folder, so real client data is never written to
 *
 * Usage:
 *   node scripts/smoke-test.js
 *   node scripts/smoke-test.js --data "D:\copy-of-client\WishSync"
 */
const fs = require('fs');
const os = require('os');
const path = require('path');
const http = require('http');
const { spawn, execFile } = require('child_process');

const ROOT = path.resolve(__dirname, '..');
const PORT = 3849;
const argIdx = process.argv.indexOf('--data');
const sourceDataDir = argIdx !== -1
  ? path.resolve(process.argv[argIdx + 1])
  : path.join(process.env.APPDATA || '', 'WishSync');

function findBrowser() {
  const candidates = [
    process.env.PUPPETEER_EXECUTABLE_PATH,
    'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
    'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
    'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe',
    '/usr/bin/google-chrome',
    '/usr/bin/chromium'
  ].filter(Boolean);
  return candidates.find(p => fs.existsSync(p));
}

function httpGet(url, headers = {}) {
  return new Promise((resolve, reject) => {
    http.get(url, { headers }, (res) => {
      let body = '';
      res.on('data', c => { body += c; });
      res.on('end', () => resolve({ status: res.statusCode, body }));
    }).on('error', reject);
  });
}

async function waitForServer(timeoutMs = 30000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    try {
      const r = await httpGet(`http://127.0.0.1:${PORT}/api/whatsapp/status`);
      if (r.status === 200) return;
    } catch (e) {}
    await new Promise(r => setTimeout(r, 500));
  }
  throw new Error('Server did not start in time.');
}

function killTree(pid) {
  return new Promise((resolve) => {
    if (!pid) return resolve();
    if (process.platform === 'win32') {
      execFile('taskkill', ['/PID', String(pid), '/T', '/F'], { windowsHide: true }, () => resolve());
    } else {
      try { process.kill(pid, 'SIGKILL'); } catch (e) {}
      resolve();
    }
  });
}

async function main() {
  const failures = [];
  const tmpRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'wishsync-smoke-'));
  const tmpAppData = path.join(tmpRoot, 'Roaming');
  const tmpDataDir = path.join(tmpAppData, 'WishSync');
  fs.mkdirSync(tmpDataDir, { recursive: true });

  console.log(`[Smoke] Source data: ${sourceDataDir} ${fs.existsSync(sourceDataDir) ? '' : '(not found, using empty data)'}`);
  for (const f of ['settings.json', 'sent_log.json']) {
    const src = path.join(sourceDataDir, f);
    if (fs.existsSync(src)) fs.copyFileSync(src, path.join(tmpDataDir, f));
  }
  const srcAssets = path.join(sourceDataDir, 'assets');
  if (fs.existsSync(srcAssets)) fs.cpSync(srcAssets, path.join(tmpDataDir, 'assets'), { recursive: true });

  let server = null;
  let browser = null;
  try {
    server = spawn(process.execPath, ['src/index.js'], {
      cwd: ROOT,
      env: {
        ...process.env,
        APPDATA: tmpAppData,
        PORT: String(PORT),
        OPEN_BROWSER_ON_BOOT: 'false',
        WISHSYNC_SAFE_MODE: 'true'
      },
      stdio: 'ignore',
      windowsHide: true
    });

    await waitForServer();
    console.log('[Smoke] Server is up.');

    // Cross-site / rebinding requests must be refused, same-origin must work
    const evilOrigin = await httpGet(`http://127.0.0.1:${PORT}/api/settings`, { Origin: 'https://evil.example' });
    if (evilOrigin.status !== 403) failures.push(`Cross-site request was not blocked (status ${evilOrigin.status}).`);
    const evilHost = await httpGet(`http://127.0.0.1:${PORT}/api/settings`, { Host: 'evil.example' });
    if (evilHost.status !== 403) failures.push(`Foreign Host header was not blocked (status ${evilHost.status}).`);
    const goodOrigin = await httpGet(`http://127.0.0.1:${PORT}/api/settings`, { Origin: `http://localhost:${PORT}` });
    if (goodOrigin.status !== 200) failures.push(`Same-origin request was rejected (status ${goodOrigin.status}).`);
    else if (/githubToken"\s*:\s*"[^"]+"/.test(goodOrigin.body)) failures.push('GET /api/settings leaks githubToken.');

    const diag = await httpGet(`http://127.0.0.1:${PORT}/api/diagnostics`);
    if (diag.status !== 200 || !diag.body.includes('WishSync diagnostics')) {
      failures.push(`Diagnostics endpoint failed (status ${diag.status}).`);
    } else if (/github_pat_|ghp_|GOCSPX-/.test(diag.body)) {
      failures.push('Diagnostics report appears to contain a secret.');
    } else {
      console.log('[Smoke] Diagnostics endpoint OK.');
    }

    const executablePath = findBrowser();
    if (!executablePath) throw new Error('No Chrome/Edge found. Set PUPPETEER_EXECUTABLE_PATH.');

    const puppeteer = require('puppeteer');
    browser = await puppeteer.launch({
      headless: true,
      executablePath,
      args: ['--no-sandbox', '--disable-gpu'],
      userDataDir: path.join(tmpRoot, 'browser')
    });
    const page = await browser.newPage();

    page.on('request', (req) => {
      const url = req.url();
      if (/cdn\.tailwindcss\.com|cdnjs\.cloudflare\.com/.test(url)) {
        failures.push(`Dashboard depends on an external CDN again: ${url}`);
      }
    });
    page.on('response', (resp) => {
      const url = resp.url();
      if ((url.includes('/api/') || url.includes('/auth/')) && (resp.status() === 403 || resp.status() >= 500)) {
        failures.push(`API call failed in dashboard: ${resp.status()} ${url}`);
      }
    });
    page.on('pageerror', (err) => failures.push(`Page error: ${err.message}`));
    page.on('console', (msg) => {
      if (msg.type() !== 'error') return;
      const text = msg.text();
      if (/Failed to load resource/i.test(text)) return; // offline CDN/font hiccups are not script failures
      failures.push(`Console error: ${text}`);
    });

    // Use "localhost" exactly like the Electron window does, to prove the 127.0.0.1 binding is reachable.
    await page.goto(`http://localhost:${PORT}/`, { waitUntil: 'domcontentloaded', timeout: 20000 });

    let loaded = false;
    for (let i = 0; i < 20 && !loaded; i++) {
      await new Promise(r => setTimeout(r, 500));
      loaded = await page.evaluate(() => {
        const el = document.getElementById('todayBirthdaysList');
        return Boolean(el) && !/Loading/i.test(el.innerText || '');
      });
    }
    if (!loaded) failures.push('Dashboard is still showing "Loading..." after 10 seconds.');

    const hasHandlers = await page.evaluate(() => typeof fetchAllState === 'function' && typeof openReportModal === 'function');
    if (!hasHandlers) failures.push('Dashboard script did not initialise (expected functions are missing).');

    // Opening the key dialogs must not throw
    await page.evaluate(() => {
      document.getElementById('openReportModalBtn')?.click();
      document.getElementById('openManualSendModalBtn')?.click();
    });
    await new Promise(r => setTimeout(r, 300));
  } catch (err) {
    failures.push(err.message);
  } finally {
    if (browser) await browser.close().catch(() => {});
    if (server) await killTree(server.pid);
    try { fs.rmSync(tmpRoot, { recursive: true, force: true }); } catch (e) {}
  }

  if (failures.length) {
    console.error('\n[Smoke] FAILED');
    failures.forEach(f => console.error('  - ' + f));
    process.exit(1);
  }
  console.log('[Smoke] PASSED: dashboard loaded with no script errors.');
}

main();
