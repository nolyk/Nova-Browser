import { autoUpdater } from 'electron-updater';
import { BrowserWindow, ipcMain } from 'electron';
import { IPC } from '../shared/constants';

let mainWindow: BrowserWindow | null = null;

export function setupAutoUpdater(win: BrowserWindow): void {
  mainWindow = win;

  autoUpdater.autoDownload = false;
  autoUpdater.autoInstallOnAppQuit = true;

  autoUpdater.on('checking-for-update', () => {
    sendStatusToWindow('Checking for updates...');
  });

  autoUpdater.on('update-available', (info) => {
    sendStatusToWindow('Update available: ' + info.version);
    if (mainWindow) {
      mainWindow.webContents.send('update:available', info);
    }
  });

  autoUpdater.on('update-not-available', () => {
    sendStatusToWindow('You are running the latest version.');
    if (mainWindow) {
      mainWindow.webContents.send('update:not-available');
    }
  });

  autoUpdater.on('error', (err) => {
    sendStatusToWindow('Update error: ' + err.message);
    if (mainWindow) {
      mainWindow.webContents.send('update:error', err.message);
    }
  });

  autoUpdater.on('download-progress', (progress) => {
    if (mainWindow) {
      mainWindow.webContents.send('update:progress', progress);
    }
  });

  autoUpdater.on('update-downloaded', () => {
    sendStatusToWindow('Update downloaded. It will be installed on restart.');
    if (mainWindow) {
      mainWindow.webContents.send('update:downloaded');
    }
  });
}

export function checkForUpdates(): void {
  try {
    autoUpdater.checkForUpdates();
  } catch (err) {
    console.error('Auto-update check failed:', err);
  }
}

export function downloadUpdate(): void {
  autoUpdater.downloadUpdate();
}

export function installUpdate(): void {
  autoUpdater.quitAndInstall();
}

function sendStatusToWindow(message: string): void {
  console.log('[AutoUpdater]', message);
}

export function setupAutoUpdaterIpc(): void {
  ipcMain.handle(IPC.SYSTEM_CHECK_UPDATE, () => {
    checkForUpdates();
  });

  ipcMain.handle('update:download', () => {
    downloadUpdate();
  });

  ipcMain.handle('update:install', () => {
    installUpdate();
  });
}
