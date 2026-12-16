const path = require('path');
const fs = require('fs');
require('dotenv').config({ path: path.resolve(__dirname, '../../.env') });

const ROOT_DIR = path.resolve(__dirname, '../../');

// In packaged electron mode, user data must be written to %APPDATA%/WishSync
function resolveDataDir() {
  if (process.env.APPDATA) {
    const appDataWishSync = path.join(process.env.APPDATA, 'WishSync');
    if (!fs.existsSync(appDataWishSync)) {
      try {
        fs.mkdirSync(appDataWishSync, { recursive: true });
      } catch (e) {
        // Fallback to local data folder
      }
    }
    return appDataWishSync;
  }
  return path.join(ROOT_DIR, 'data');
}

const DATA_DIR = resolveDataDir();
const LOCAL_DATA_DIR = path.join(ROOT_DIR, 'data');

// Migrate existing local data files (settings.json, sent_log.json, tokens, assets) on first run
function migrateLocalData() {
  if (DATA_DIR === LOCAL_DATA_DIR) return;
  try {
    const filesToMigrate = ['settings.json', 'sent_log.json', 'google_token.json', 'credentials.json'];
    for (const f of filesToMigrate) {
      const src = path.join(LOCAL_DATA_DIR, f);
      const dst = path.join(DATA_DIR, f);
      if (fs.existsSync(src) && !fs.existsSync(dst)) {
        fs.copyFileSync(src, dst);
      }
    }

    const srcAssets = path.join(LOCAL_DATA_DIR, 'assets');
    const dstAssets = path.join(DATA_DIR, 'assets');
    if (fs.existsSync(srcAssets) && !fs.existsSync(dstAssets)) {
      fs.cpSync(srcAssets, dstAssets, { recursive: true });
    }
  } catch (err) {
    console.warn('[Storage] Migration note:', err.message);
  }
}

migrateLocalData();

// Ensure asset folder exists
const ASSETS_DIR = path.join(DATA_DIR, 'assets');
if (!fs.existsSync(ASSETS_DIR)) {
  fs.mkdirSync(ASSETS_DIR, { recursive: true });
}

const SENT_LOG_PATH = path.join(DATA_DIR, 'sent_log.json');
const SAMPLE_CSV_PATH = path.join(LOCAL_DATA_DIR, 'sample_students.csv');

/**
 * Prefer writable AppData credentials for packaged installs.
 * Falls back to project-root credentials.json in development.
 */
function resolveGoogleCredentialsPath() {
  if (process.env.GOOGLE_CREDENTIALS_PATH) {
    return path.resolve(ROOT_DIR, process.env.GOOGLE_CREDENTIALS_PATH);
  }
  const appDataCreds = path.join(DATA_DIR, 'credentials.json');
  const rootCreds = path.join(ROOT_DIR, 'credentials.json');
  if (fs.existsSync(appDataCreds)) return appDataCreds;
  if (DATA_DIR !== LOCAL_DATA_DIR && fs.existsSync(rootCreds)) {
    try {
      fs.copyFileSync(rootCreds, appDataCreds);
      return appDataCreds;
    } catch (e) {
      return rootCreds;
    }
  }
  if (fs.existsSync(rootCreds)) return rootCreds;
  return appDataCreds;
}

module.exports = {
  ROOT_DIR,
  DATA_DIR,
  ASSETS_DIR,
  SENT_LOG_PATH,
  SAMPLE_CSV_PATH,
  PORT: parseInt(process.env.PORT, 10) || 3847,
  // The dashboard server only listens on this PC by default. Set HOST=0.0.0.0 to expose it on the network.
  HOST: process.env.HOST || '127.0.0.1',
  // Used by the release smoke test: serves the dashboard without WhatsApp, scheduler or updater activity.
  SAFE_MODE: process.env.WISHSYNC_SAFE_MODE === 'true',
  TIMEZONE: process.env.TIMEZONE || 'Asia/Colombo',
  OPEN_BROWSER_ON_BOOT: process.env.OPEN_BROWSER_ON_BOOT !== 'false',
  SPREADSHEET_ID: process.env.SPREADSHEET_ID || '',
  SHEET_NAME: process.env.SHEET_NAME || 'INQUIRY DETAILS 2026/27',
  GOOGLE_CREDENTIALS_PATH: resolveGoogleCredentialsPath(),
  DATA_SOURCE_FALLBACK: process.env.DATA_SOURCE_FALLBACK === 'true',
  WHATSAPP_CLIENT_ID: process.env.WHATSAPP_CLIENT_ID || 'wishsync-session',
  AUTO_SEND_ON_BOOT: process.env.AUTO_SEND_ON_BOOT === 'true',
  AUTO_SEND_DELAY_SECONDS: parseInt(process.env.AUTO_SEND_DELAY_SECONDS, 10) || 10,
  MIN_DISPATCH_DELAY_MS: parseInt(process.env.MIN_DISPATCH_DELAY_MS, 10) || 5000,
  MAX_DISPATCH_DELAY_MS: parseInt(process.env.MAX_DISPATCH_DELAY_MS, 10) || 12000,
  DEFAULT_TEMPLATE: process.env.DEFAULT_TEMPLATE || 'Dear {name}, on behalf of Sussex, we wish you a very Happy Birthday! 🎂🎉 May this special day bring you immense joy, happiness, and great success ahead!',
  GITHUB_TOKEN: process.env.GITHUB_TOKEN || '',
  GITHUB_REPO_OWNER: process.env.GITHUB_REPO_OWNER || 'mahimapaseda',
  GITHUB_REPO_NAME: process.env.GITHUB_REPO_NAME || 'Sussex_wishsync-whatsapp'
};
