import {
  app,
  BrowserWindow,
  session,
  Menu,
  globalShortcut,
  nativeTheme,
  ipcMain,
} from 'electron';
import path from 'path';
import { setupIpcHandlers } from './ipc-handlers';
import { setupDownloadManager, setupDownloadIpc } from './download-manager';
import { setupAutoUpdater, setupAutoUpdaterIpc } from './auto-updater';
import { setupProtocolHandlers, setupCustomProtocols } from './protocol-handler';
import { createApplicationMenu } from './menu';
import { getDatabase, closeDatabase } from './database/db';
import { getSettings } from './database/settings';
import { saveSession, getLastSession } from './session-manager';
import { IPC } from '../shared/constants';

// Setup custom protocols before app ready
setupCustomProtocols();

const windows = new Map<number, BrowserWindow>();
let mainWindow: BrowserWindow | null = null;

const isDev = process.env.NODE_ENV === 'development';

function getMainWindow(): BrowserWindow | null {
  return mainWindow;
}

export function createBrowserWindow(isIncognito: boolean = false): BrowserWindow {
  const settings = getSettings();

  const win = new BrowserWindow({
    width: 1280,
    height: 800,
    minWidth: 400,
    minHeight: 300,
    frame: false,
    titleBarStyle: 'hidden',
    backgroundColor: nativeTheme.shouldUseDarkColors ? '#1e1e1e' : '#ffffff',
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      sandbox: false,
      nodeIntegration: false,
      webviewTag: true,
      spellcheck: true,
      defaultEncoding: 'UTF-8',
    },
    show: false,
    icon: path.join(__dirname, '..', 'assets', 'icons', 'app-icons', 'app-icon-256.png'),
  });

  windows.set(win.id, win);

  if (!mainWindow) {
    mainWindow = win;
  }

  // Load the renderer
  if (isDev) {
    win.loadURL('http://localhost:3000');
  } else {
    win.loadFile(path.join(__dirname, '..', 'renderer', 'index.html'));
  }

  // Show when ready
  win.once('ready-to-show', () => {
    win.show();
    if (settings.startupBehavior === 'restore-session' && !isIncognito) {
      // Session restore handled by renderer
    }
  });

  // Window state events
  win.on('maximize', () => {
    win.webContents.send(IPC.WINDOW_MAXIMIZED_STATE, true);
  });

  win.on('unmaximize', () => {
    win.webContents.send(IPC.WINDOW_MAXIMIZED_STATE, false);
  });

  win.on('enter-full-screen', () => {
    win.webContents.send('window:fullscreen-changed', true);
  });

  win.on('leave-full-screen', () => {
    win.webContents.send('window:fullscreen-changed', false);
  });

  win.on('closed', () => {
    windows.delete(win.id);
    if (mainWindow === win) {
      mainWindow = windows.size > 0 ? windows.values().next().value! : null;
    }
  });

  // Setup download manager for this window
  setupDownloadManager(win);

  // Setup menu
  const menu = createApplicationMenu(win);
  Menu.setApplicationMenu(menu);

  // Setup auto-updater
  setupAutoUpdater(win);

  // Incognito mode - use separate session
  if (isIncognito) {
    const partitionName = `incognito-${Date.now()}`;
    win.webContents.send('window:incognito', true);
  }

  // Permission handler
  win.webContents.session.setPermissionRequestHandler((webContents, permission, callback) => {
    const url = webContents.getURL();
    try {
      const hostname = new URL(url).hostname;
      const { checkSitePermission } = require('./database/settings');
      const stored = checkSitePermission(hostname, permission);
      if (stored !== null) {
        callback(stored);
        return;
      }
    } catch {}

    // Ask user via renderer
    win.webContents.send(IPC.PERMISSION_REQUEST, { permission, url });
    ipcMain.once(IPC.PERMISSION_RESPONSE, (_e, { allowed }) => {
      callback(allowed);
    });
  });

  // Ad blocker - basic implementation
  if (settings.adBlockerEnabled) {
    setupAdBlocker(win);
  }

  return win;
}

function setupAdBlocker(_win: BrowserWindow): void {
  // Now handled by the full AdBlocker engine
  const { createAdBlocker } = require('./adblocker');
  const adBlocker = createAdBlocker(app.getPath('userData'));
  adBlocker.initialize();
}

function setupNewFeatureIpc(): void {
  // Ad Blocker IPC
  ipcMain.handle('adblocker:get-state', () => {
    try {
      const { getAdBlocker } = require('./adblocker');
      const ab = getAdBlocker();
      return ab ? ab.getState() : null;
    } catch { return null; }
  });

  ipcMain.handle('adblocker:set-enabled', (_e: any, enabled: boolean) => {
    try {
      const { getAdBlocker } = require('./adblocker');
      getAdBlocker()?.setEnabled(enabled);
    } catch {}
  });

  ipcMain.handle('adblocker:toggle-list', (_e: any, listId: string, enabled: boolean) => {
    try {
      const { getAdBlocker } = require('./adblocker');
      getAdBlocker()?.toggleFilterList(listId, enabled);
    } catch {}
  });

  ipcMain.handle('adblocker:add-whitelist', (_e: any, hostname: string) => {
    try {
      const { getAdBlocker } = require('./adblocker');
      getAdBlocker()?.addToWhitelist(hostname);
    } catch {}
  });

  ipcMain.handle('adblocker:remove-whitelist', (_e: any, hostname: string) => {
    try {
      const { getAdBlocker } = require('./adblocker');
      getAdBlocker()?.removeFromWhitelist(hostname);
    } catch {}
  });

  ipcMain.handle('adblocker:set-custom-rules', (_e: any, rules: string[]) => {
    try {
      const { getAdBlocker } = require('./adblocker');
      getAdBlocker()?.setCustomRules(rules);
    } catch {}
  });

  ipcMain.handle('adblocker:get-page-stats', (_e: any, hostname: string) => {
    try {
      const { getAdBlocker } = require('./adblocker');
      return getAdBlocker()?.getPageStats(hostname) || { ads: 0, trackers: 0 };
    } catch { return { ads: 0, trackers: 0 }; }
  });

  ipcMain.handle('adblocker:is-whitelisted', (_e: any, hostname: string) => {
    try {
      const { getAdBlocker } = require('./adblocker');
      return getAdBlocker()?.isHostnameWhitelisted(hostname) || false;
    } catch { return false; }
  });

  ipcMain.handle('adblocker:force-update', async () => {
    try {
      const { getAdBlocker } = require('./adblocker');
      await getAdBlocker()?.forceUpdateLists();
    } catch {}
  });

  // VPN / Proxy IPC
  ipcMain.handle('vpn:set-proxy', async (_e: any, proxyRule: string) => {
    try {
      await session.defaultSession.setProxy({ proxyRules: proxyRule });
    } catch (err) {
      throw err;
    }
  });

  ipcMain.handle('vpn:clear-proxy', async () => {
    try {
      await session.defaultSession.setProxy({ proxyRules: '' });
    } catch {}
  });

  // Screenshot capture IPC
  ipcMain.handle('screenshot:capture-visible', async (event) => {
    try {
      const win = BrowserWindow.fromWebContents(event.sender);
      if (win) {
        const image = await win.webContents.capturePage();
        return image.toDataURL();
      }
    } catch {}
    return null;
  });
}

// App lifecycle
app.whenReady().then(() => {
  // Initialize database
  getDatabase();

  // Setup protocol handlers
  setupProtocolHandlers();

  // Setup IPC handlers
  setupIpcHandlers(getMainWindow);
  setupDownloadIpc();
  setupAutoUpdaterIpc();
  setupNewFeatureIpc();

  // Create main window
  createBrowserWindow();

  // Handle macOS activate
  app.on('activate', () => {
    if (windows.size === 0) {
      createBrowserWindow();
    }
  });
});

// Save session on quit
app.on('before-quit', () => {
  try {
    const windowData = Array.from(windows.values()).map(win => ({
      id: String(win.id),
      tabs: [],
      activeTabId: '',
      isIncognito: false,
      windowState: {
        x: win.getBounds().x,
        y: win.getBounds().y,
        width: win.getBounds().width,
        height: win.getBounds().height,
        isMaximized: win.isMaximized(),
        isFullScreen: win.isFullScreen(),
      },
    }));

    saveSession({
      windows: windowData,
      lastSaved: Date.now(),
    });
  } catch (err) {
    console.error('Failed to save session:', err);
  }
});

app.on('window-all-closed', () => {
  closeDatabase();
  if (process.platform !== 'darwin') {
    app.quit();
  }
});

// Handle second instance
const gotTheLock = app.requestSingleInstanceLock();
if (!gotTheLock) {
  app.quit();
} else {
  app.on('second-instance', (_event, commandLine) => {
    if (mainWindow) {
      if (mainWindow.isMinimized()) mainWindow.restore();
      mainWindow.focus();

      // Open URL from command line
      const url = commandLine.find(arg => arg.startsWith('http://') || arg.startsWith('https://'));
      if (url) {
        mainWindow.webContents.send(IPC.TAB_CREATE, { url });
      }
    }
  });
}

// Handle certificate errors
app.on('certificate-error', (event, _webContents, _url, _error, _certificate, callback) => {
  event.preventDefault();
  callback(false); // Deny by default for security
});

// Disable hardware acceleration if setting says so
try {
  const settings = getSettings();
  if (!settings.hardwareAcceleration) {
    app.disableHardwareAcceleration();
  }
} catch {
  // Settings not yet available
}
