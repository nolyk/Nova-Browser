import { ipcMain, BrowserWindow, dialog, shell, app, clipboard } from 'electron';
import path from 'path';
import fs from 'fs';
import { IPC } from '../shared/constants';
import * as historyDb from './database/history';
import * as bookmarksDb from './database/bookmarks';
import * as passwordsDb from './database/passwords';
import * as settingsDb from './database/settings';
import { OmniboxSuggestion } from '../shared/types';

export function setupIpcHandlers(getMainWindow: () => BrowserWindow | null): void {
  // ---- Window Controls ----
  ipcMain.handle(IPC.WINDOW_MINIMIZE, () => {
    const win = getMainWindow();
    if (win) win.minimize();
  });

  ipcMain.handle(IPC.WINDOW_MAXIMIZE, () => {
    const win = getMainWindow();
    if (win) {
      if (win.isMaximized()) {
        win.unmaximize();
      } else {
        win.maximize();
      }
      return win.isMaximized();
    }
    return false;
  });

  ipcMain.handle(IPC.WINDOW_CLOSE, () => {
    const win = getMainWindow();
    if (win) win.close();
  });

  ipcMain.handle(IPC.WINDOW_IS_MAXIMIZED, () => {
    const win = getMainWindow();
    return win ? win.isMaximized() : false;
  });

  ipcMain.handle(IPC.WINDOW_FULLSCREEN, (_e, { enabled }) => {
    const win = getMainWindow();
    if (win) win.setFullScreen(enabled);
  });

  ipcMain.handle(IPC.WINDOW_NEW, (_e, opts) => {
    const { createBrowserWindow } = require('./main');
    createBrowserWindow(opts?.incognito || false);
  });

  // ---- History ----
  ipcMain.handle(IPC.HISTORY_GET, (_e, args) => {
    return historyDb.getHistory(args?.limit || 100, args?.offset || 0, args?.query);
  });

  ipcMain.handle(IPC.HISTORY_ADD, (_e, args) => {
    return historyDb.addHistoryEntry(args.url, args.title, args.favicon || '');
  });

  ipcMain.handle(IPC.HISTORY_DELETE, (_e, args) => {
    historyDb.deleteHistoryEntries(args.ids);
  });

  ipcMain.handle(IPC.HISTORY_CLEAR, (_e, args) => {
    historyDb.clearHistory(args?.timeRange);
  });

  ipcMain.handle(IPC.HISTORY_SEARCH, (_e, args) => {
    return historyDb.searchHistory(args.query);
  });

  // ---- Bookmarks ----
  ipcMain.handle(IPC.BOOKMARKS_GET_ALL, () => {
    return bookmarksDb.getBookmarkTree();
  });

  ipcMain.handle(IPC.BOOKMARKS_ADD, (_e, args) => {
    return bookmarksDb.addBookmark(args.title, args.url, args.parentId, args.favicon || '', args.isFolder || false);
  });

  ipcMain.handle(IPC.BOOKMARKS_UPDATE, (_e, args) => {
    bookmarksDb.updateBookmark(args.id, args);
  });

  ipcMain.handle(IPC.BOOKMARKS_DELETE, (_e, args) => {
    bookmarksDb.deleteBookmark(args.id);
  });

  ipcMain.handle(IPC.BOOKMARKS_SEARCH, (_e, args) => {
    return bookmarksDb.searchBookmarks(args.query);
  });

  ipcMain.handle(IPC.BOOKMARKS_MOVE, (_e, args) => {
    bookmarksDb.moveBookmark(args.id, args.newParentId, args.sortOrder);
  });

  ipcMain.handle(IPC.BOOKMARKS_IMPORT, async () => {
    const win = getMainWindow();
    if (!win) return 0;
    const result = await dialog.showOpenDialog(win, {
      filters: [{ name: 'HTML Files', extensions: ['html', 'htm'] }],
      properties: ['openFile'],
    });
    if (result.canceled || result.filePaths.length === 0) return 0;
    const html = fs.readFileSync(result.filePaths[0], 'utf8');
    return bookmarksDb.importBookmarksFromHtml(html);
  });

  ipcMain.handle(IPC.BOOKMARKS_EXPORT, async () => {
    const win = getMainWindow();
    if (!win) return false;
    const result = await dialog.showSaveDialog(win, {
      defaultPath: 'bookmarks.html',
      filters: [{ name: 'HTML Files', extensions: ['html'] }],
    });
    if (result.canceled || !result.filePath) return false;
    const html = bookmarksDb.exportBookmarksToHtml();
    fs.writeFileSync(result.filePath, html, 'utf8');
    return true;
  });

  // ---- Passwords ----
  ipcMain.handle(IPC.PASSWORDS_GET_ALL, () => {
    return passwordsDb.getAllPasswords();
  });

  ipcMain.handle(IPC.PASSWORDS_ADD, (_e, args) => {
    return passwordsDb.addPassword(args.url, args.username, args.password);
  });

  ipcMain.handle(IPC.PASSWORDS_UPDATE, (_e, args) => {
    passwordsDb.updatePassword(args.id, args);
  });

  ipcMain.handle(IPC.PASSWORDS_DELETE, (_e, args) => {
    passwordsDb.deletePassword(args.id);
  });

  ipcMain.handle(IPC.PASSWORDS_GENERATE, () => {
    return passwordsDb.generateStrongPassword();
  });

  // ---- Settings ----
  ipcMain.handle(IPC.SETTINGS_GET, () => {
    return settingsDb.getSettings();
  });

  ipcMain.handle(IPC.SETTINGS_UPDATE, (_e, updates) => {
    const newSettings = settingsDb.updateSettings(updates);
    // Broadcast to all windows
    BrowserWindow.getAllWindows().forEach(w => {
      w.webContents.send(IPC.SETTINGS_CHANGED, newSettings);
    });
    return newSettings;
  });

  ipcMain.handle(IPC.SETTINGS_RESET, () => {
    const defaultSettings = settingsDb.resetSettings();
    BrowserWindow.getAllWindows().forEach(w => {
      w.webContents.send(IPC.SETTINGS_CHANGED, defaultSettings);
    });
    return defaultSettings;
  });

  // ---- Privacy ----
  ipcMain.handle(IPC.PRIVACY_CLEAR_DATA, async (_e, args) => {
    const { types, timeRange } = args;
    if (types.includes('history')) historyDb.clearHistory(timeRange);
    if (types.includes('passwords')) passwordsDb.clearAllPasswords();
    if (types.includes('cookies')) {
      const win = getMainWindow();
      if (win) {
        await win.webContents.session.clearStorageData({ storages: ['cookies'] });
      }
    }
    if (types.includes('cache')) {
      const win = getMainWindow();
      if (win) {
        await win.webContents.session.clearCache();
      }
    }
    if (types.includes('localStorage')) {
      const win = getMainWindow();
      if (win) {
        await win.webContents.session.clearStorageData({ storages: ['localstorage'] });
      }
    }
    return true;
  });

  ipcMain.handle(IPC.PRIVACY_GET_PERMISSIONS, (_e, args) => {
    return settingsDb.getSitePermissions(args?.hostname);
  });

  ipcMain.handle(IPC.PRIVACY_SET_PERMISSION, (_e, permission) => {
    settingsDb.setSitePermission(permission);
  });

  ipcMain.handle(IPC.PRIVACY_GET_COOKIES, (_e, args) => {
    return settingsDb.getCookieRules();
  });

  ipcMain.handle(IPC.PRIVACY_SET_COOKIE_RULE, (_e, rule) => {
    settingsDb.setCookieRule(rule);
  });

  // ---- Omnibox ----
  ipcMain.handle(IPC.OMNIBOX_SUGGEST, (_e, args) => {
    const { query } = args;
    if (!query || query.length < 2) return [];

    const suggestions: OmniboxSuggestion[] = [];

    // History suggestions
    const historyResults = historyDb.getHistoryForOmnibox(query, 5);
    historyResults.forEach(h => {
      suggestions.push({
        type: 'history',
        title: h.title,
        url: h.url,
        favicon: h.favicon,
      });
    });

    // Bookmark suggestions
    const bookmarkResults = bookmarksDb.getBookmarksForOmnibox(query, 5);
    bookmarkResults.forEach(b => {
      if (!suggestions.find(s => s.url === b.url)) {
        suggestions.push({
          type: 'bookmark',
          title: b.title,
          url: b.url,
          favicon: b.favicon,
        });
      }
    });

    return suggestions.slice(0, 8);
  });

  // ---- System ----
  ipcMain.handle(IPC.SYSTEM_OPEN_EXTERNAL, (_e, args) => {
    shell.openExternal(args.url);
  });

  ipcMain.handle(IPC.SYSTEM_GET_VERSION, () => {
    return {
      appVersion: app.getVersion(),
      electronVersion: process.versions.electron,
      chromeVersion: process.versions.chrome,
      nodeVersion: process.versions.node,
      v8Version: process.versions.v8,
      osVersion: process.platform + ' ' + process.arch,
    };
  });

  ipcMain.handle(IPC.SYSTEM_SELECT_FOLDER, async () => {
    const win = getMainWindow();
    if (!win) return null;
    const result = await dialog.showOpenDialog(win, {
      properties: ['openDirectory'],
    });
    if (result.canceled) return null;
    return result.filePaths[0];
  });

  ipcMain.handle(IPC.SYSTEM_SELECT_FILE, async (_e, args) => {
    const win = getMainWindow();
    if (!win) return null;
    const result = await dialog.showOpenDialog(win, {
      filters: args?.filters || [],
      properties: ['openFile'],
    });
    if (result.canceled) return null;
    return result.filePaths[0];
  });

  // ---- QR Code ----
  ipcMain.handle(IPC.QR_GENERATE, async (_e, args) => {
    try {
      const QRCode = require('qrcode');
      const dataUrl = await QRCode.toDataURL(args.url, { width: 256, margin: 2 });
      return dataUrl;
    } catch (err) {
      console.error('QR generation error:', err);
      return null;
    }
  });

  // ---- Frequent Sites ----
  ipcMain.handle('frequent-sites:get', (_e, args) => {
    return historyDb.getFrequentSites(args?.limit || 8);
  });

  // ---- Bookmark check ----
  ipcMain.handle('bookmarks:is-bookmarked', (_e, args) => {
    return bookmarksDb.isUrlBookmarked(args.url);
  });

  ipcMain.handle('bookmarks:get-bar-items', () => {
    return bookmarksDb.getBookmarksBarItems();
  });

  // ---- Session ----
  ipcMain.handle(IPC.SESSION_SAVE, (_e, data) => {
    const { saveSession } = require('./session-manager');
    saveSession(data);
  });

  ipcMain.handle(IPC.SESSION_RESTORE, () => {
    const { getLastSession } = require('./session-manager');
    return getLastSession();
  });

  // ---- Process Info / Task Manager ----
  ipcMain.handle(IPC.SYSTEM_GET_PROCESS_INFO, () => {
    const metrics = app.getAppMetrics();
    return metrics.map(m => ({
      pid: m.pid,
      type: m.type,
      cpu: m.cpu.percentCPUUsage,
      memory: m.memory.workingSetSize,
    }));
  });
}
