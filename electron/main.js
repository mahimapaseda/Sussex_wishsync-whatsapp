const { app, BrowserWindow, Tray, Menu, session, shell, dialog } = require('electron');
const path = require('path');
const fs = require('fs');

// Enforce single instance lock so the app never duplicates in memory on boot
const gotTheLock = app.requestSingleInstanceLock();
if (!gotTheLock) {
  app.quit();
  process.exit(0);
}

// Low-memory Chromium flags tuned for 4GB RAM Windows PCs
app.commandLine.appendSwitch('disable-gpu');
app.commandLine.appendSwitch('disable-software-rasterizer');
app.commandLine.appendSwitch('disable-background-networking');
app.commandLine.appendSwitch('disable-extensions');
app.commandLine.appendSwitch('disable-sync');
app.commandLine.appendSwitch('disable-translate');
app.commandLine.appendSwitch('mute-audio');
app.commandLine.appendSwitch('aggressive-cache-discard');
app.commandLine.appendSwitch('disk-cache-size', '10485760');
app.commandLine.appendSwitch('media-cache-size', '5242880');
app.commandLine.appendSwitch('disable-features', 'CalculateNativeWinOcclusion,AudioServiceOutOfProcess,MediaRouter,OptimizationHints');
app.commandLine.appendSwitch('renderer-process-limit', '1');
app.commandLine.appendSwitch('js-flags', '--max-old-space-size=128 --optimize-for-size');

let mainWindow = null;
let tray = null;
let isQuitting = false;
let shutdownCompleted = false;
let quitPromise = null;
let backendModule = null;

// Determine if started hidden (e.g. from Windows boot auto-run)
const isStartMinimized = process.argv.includes('--hidden') || process.argv.includes('--minimized');

// Start Express Backend directly inside the Node main runtime
const PORT = process.env.PORT || 3847;

global.wishSyncTrayNotify = (title, content) => {
  if (tray) {
    try {
      tray.displayBalloon?.({ title, content });
    } catch (e) {}
  }
};

function startBackendServer() {
  try {
    require('../src/services/logger').install();
    process.env.OPEN_BROWSER_ON_BOOT = 'false'; // prevent duplicate system browser opens
    process.env.STARTUP_BOOT = isStartMinimized ? 'true' : 'false';
    backendModule = require('../src/index.js');
    console.log('[Electron] Embedded WishSync Express server active on port ' + PORT + (isStartMinimized ? ' (Windows boot standby)' : ''));
  } catch (err) {
    console.error('[Electron] Failed to start embedded backend:', err);
  }
}

function getIconPath() {
  const ico = path.join(__dirname, '../build/icon.ico');
  const png = path.join(__dirname, '../build/icon.png');
  if (fs.existsSync(ico)) return ico;
  if (fs.existsSync(png)) return png;
  return null;
}

function createWindow() {
  if (mainWindow) {
    if (mainWindow.isMinimized()) mainWindow.restore();
    mainWindow.show();
    mainWindow.focus();
    return;
  }

  const iconPath = getIconPath();
  mainWindow = new BrowserWindow({
    width: 1240,
    height: 820,
    minWidth: 900,
    minHeight: 600,
    title: 'WishSync - Sussex College Network',
    icon: iconPath,
    backgroundColor: '#F4F5F7',
    show: false, // Don't show until ready-to-show
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
      preload: path.join(__dirname, 'preload.js')
    }
  });

  // Remove default menu bar for clean native app appearance
  mainWindow.setMenuBarVisibility(false);

  mainWindow.loadURL(`http://localhost:${PORT}`);

  mainWindow.once('ready-to-show', () => {
    console.log('[Electron] Main window ready-to-show');
    mainWindow.show();
  });

  // Closing the app window immediately hides UI and shuts down all background tasks cleanly
  mainWindow.on('close', (event) => {
    if (!shutdownCompleted) {
      event.preventDefault();
      if (mainWindow && !mainWindow.isDestroyed()) {
        mainWindow.hide();
      }
      quitApplication();
    }
  });

  // Clear window reference & renderer cache when closed; app exit terminates all background tasks
  mainWindow.on('closed', () => {
    mainWindow = null;
    session.defaultSession.clearCache().catch(() => {});
  });

  // Open external links in default OS browser
  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    if (url.startsWith('http:') || url.startsWith('https:')) {
      shell.openExternal(url);
      return { action: 'deny' };
    }
    return { action: 'allow' };
  });
}

let trayUpdateInProgress = false;

/**
 * Update path that does not depend on the dashboard page, so a broken UI can never strand a PC on an old version.
 */
async function trayCheckAndInstallUpdate() {
  if (trayUpdateInProgress) return;
  trayUpdateInProgress = true;
  try {
    const updater = require('../src/services/updater');
    global.wishSyncTrayNotify?.('WishSync Update', 'Checking for updates...');
    const result = await updater.checkForUpdates();

    if (!result.updateAvailable) {
      await dialog.showMessageBox({
        type: 'info',
        title: 'WishSync',
        message: `WishSync is up to date (v${result.currentVersion}).`
      });
      return;
    }

    const choice = await dialog.showMessageBox({
      type: 'question',
      title: 'WishSync Update',
      message: `Version ${result.latestVersion} is available (you have v${result.currentVersion}).`,
      detail: 'WishSync will download the update, close, and start the installer. Your WhatsApp link, Google sign-in, branches and delivery log are kept.',
      buttons: ['Download and Install', 'Later'],
      defaultId: 0,
      cancelId: 1
    });
    if (choice.response !== 0) return;

    global.wishSyncTrayNotify?.('WishSync Update', `Downloading version ${result.latestVersion}...`);
    await updater.downloadUpdate();
    updater.installUpdate();
  } catch (err) {
    await dialog.showMessageBox({
      type: 'error',
      title: 'WishSync Update',
      message: 'Could not complete the update.',
      detail: err.message
    });
  } finally {
    trayUpdateInProgress = false;
  }
}

function createTray() {
  const iconPath = getIconPath();
  if (!iconPath) return;

  tray = new Tray(iconPath);
  tray.setToolTip('WishSync - Sussex College Network');

  const contextMenu = Menu.buildFromTemplate([
    {
      label: 'Open WishSync',
      click: () => createWindow()
    },
    {
      label: 'Sync Google Sheets Now',
      click: () => {
        if (mainWindow) {
          mainWindow.webContents.executeJavaScript("if (typeof fetchAllState === 'function') fetchAllState();");
        } else {
          createWindow();
        }
      }
    },
    {
      label: 'WhatsApp Status / Re-Pair',
      click: () => {
        createWindow();
        mainWindow?.webContents.executeJavaScript("document.getElementById('whatsappStatusBtn')?.click();");
      }
    },
    {
      label: 'Check for Updates / Install Update',
      click: () => { trayCheckAndInstallUpdate(); }
    },
    { type: 'separator' },
    {
      label: 'Launch at Windows Startup',
      type: 'checkbox',
      checked: app.getLoginItemSettings().openAtLogin,
      click: (menuItem) => {
        app.setLoginItemSettings({
          openAtLogin: menuItem.checked,
          openAsHidden: true,
          args: ['--hidden']
        });
        rememberAutoStartChoice(menuItem.checked);
      }
    },
    { type: 'separator' },
    {
      label: 'Quit WishSync',
      click: () => {
        quitApplication();
      }
    }
  ]);

  tray.setContextMenu(contextMenu);
  tray.on('double-click', () => createWindow());
}

function readSettingsService() {
  try {
    return require('../src/services/settings');
  } catch (e) {
    return null;
  }
}

/**
 * Remembers the user's "Launch at Windows Startup" choice so it is not silently re-enabled on every launch.
 */
function rememberAutoStartChoice(enabled) {
  try {
    readSettingsService()?.updateSettings({ autoStartConfigured: true, autoStartEnabled: Boolean(enabled) });
  } catch (err) {
    console.warn('[Electron] Could not store auto-start preference:', err.message);
  }
}

// Windows auto-start is on by default, but an explicit "off" from the tray menu is respected.
// An installer upgrade removes the startup registry entry, so "on" is re-applied when it is missing.
function setupAutoStart() {
  try {
    const loginItem = app.getLoginItemSettings();
    const stored = readSettingsService()?.loadSettings() || {};
    const userDisabled = stored.autoStartConfigured === true && stored.autoStartEnabled === false;

    if (userDisabled) {
      console.log('[Electron] Windows startup is disabled by the user; leaving it off.');
      return;
    }

    if (!loginItem.openAtLogin) {
      app.setLoginItemSettings({
        openAtLogin: true,
        openAsHidden: true,
        args: ['--hidden']
      });
      console.log('[Electron] Registered WishSync for automatic Windows boot startup.');
    }

    if (!stored.autoStartConfigured) {
      rememberAutoStartChoice(true);
    }
  } catch (err) {
    console.warn('[Electron] Auto-start registration warning:', err.message);
  }
}

// Register custom protocol so browser can bring WishSync to foreground after OAuth
if (process.defaultApp) {
  if (process.argv.length >= 2) {
    app.setAsDefaultProtocolClient('wishsync', process.execPath, [path.resolve(process.argv[1])]);
  }
} else {
  app.setAsDefaultProtocolClient('wishsync');
}

// App lifecycle
app.whenReady().then(() => {
  startBackendServer();
  setupAutoStart();
  createTray();

  // If not booting silently in the background, open the primary dashboard
  if (!isStartMinimized) {
    createWindow();
  }
});

function bringWindowToForeground() {
  if (mainWindow) {
    if (mainWindow.isMinimized()) mainWindow.restore();
    mainWindow.show();
    mainWindow.focus();
    // Trigger dashboard state refresh after OAuth
    mainWindow.webContents.executeJavaScript("if (typeof fetchAllState === 'function') fetchAllState();");
  } else {
    createWindow();
  }
}

// Second instance triggered: restore existing window or handle custom protocol
app.on('second-instance', (event, commandLine) => {
  bringWindowToForeground();
});

// macOS / Windows protocol handler
app.on('open-url', (event, url) => {
  event.preventDefault();
  bringWindowToForeground();
});

async function quitApplication() {
  if (quitPromise) return quitPromise;
  isQuitting = true;

  quitPromise = (async () => {
    console.log('[Electron] Closing WishSync and ending all background tasks...');
    if (tray) {
      try {
        tray.destroy();
      } catch (e) {}
      tray = null;
    }

    const stopBackend = async () => {
      if (backendModule && typeof backendModule.shutdownBackend === 'function') {
        await backendModule.shutdownBackend();
      } else {
        const whatsappClient = require('../src/services/whatsappClient');
        await whatsappClient.shutdown();
      }
    };

    try {
      await Promise.race([
        stopBackend().catch(() => {}),
        new Promise(resolve => setTimeout(resolve, 3500))
      ]);
    } catch (e) {}

    shutdownCompleted = true;
    app.exit(0);
  })();

  return quitPromise;
}

// Expose clean exit handle for updater
global.wishSyncQuitApp = quitApplication;

app.on('before-quit', (event) => {
  if (!shutdownCompleted) {
    event.preventDefault();
    quitApplication();
  }
});

app.on('window-all-closed', () => {
  quitApplication();
});

