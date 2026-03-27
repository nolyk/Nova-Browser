import { contextBridge, ipcRenderer } from 'electron';
import { IPC } from '../shared/constants';

const electronAPI = {
  // Window controls
  windowMinimize: () => ipcRenderer.invoke(IPC.WINDOW_MINIMIZE),
  windowMaximize: () => ipcRenderer.invoke(IPC.WINDOW_MAXIMIZE),
  windowClose: () => ipcRenderer.invoke(IPC.WINDOW_CLOSE),
  windowIsMaximized: () => ipcRenderer.invoke(IPC.WINDOW_IS_MAXIMIZED),
  windowFullscreen: (enabled: boolean) => ipcRenderer.invoke(IPC.WINDOW_FULLSCREEN, { enabled }),
  windowNew: (incognito?: boolean) => ipcRenderer.invoke(IPC.WINDOW_NEW, { incognito }),

  // Tab management
  tabCreate: (opts?: { url?: string; active?: boolean }) => ipcRenderer.invoke(IPC.TAB_CREATE, opts),
  tabClose: (tabId: string) => ipcRenderer.invoke(IPC.TAB_CLOSE, { tabId }),
  tabActivate: (tabId: string) => ipcRenderer.invoke(IPC.TAB_ACTIVATE, { tabId }),
  tabNavigate: (tabId: string, url: string) => ipcRenderer.invoke(IPC.TAB_NAVIGATE, { tabId, url }),
  tabReload: (tabId: string, hard?: boolean) => ipcRenderer.invoke(IPC.TAB_RELOAD, { tabId, hard }),
  tabStop: (tabId: string) => ipcRenderer.invoke(IPC.TAB_STOP, { tabId }),
  tabGoBack: (tabId: string) => ipcRenderer.invoke(IPC.TAB_GO_BACK, { tabId }),
  tabGoForward: (tabId: string) => ipcRenderer.invoke(IPC.TAB_GO_FORWARD, { tabId }),
  tabMute: (tabId: string, muted: boolean) => ipcRenderer.invoke(IPC.TAB_MUTE, { tabId, muted }),
  tabPin: (tabId: string, pinned: boolean) => ipcRenderer.invoke(IPC.TAB_PIN, { tabId, pinned }),
  tabDuplicate: (tabId: string) => ipcRenderer.invoke(IPC.TAB_DUPLICATE, { tabId }),
  tabZoom: (tabId: string, level: number) => ipcRenderer.invoke(IPC.TAB_ZOOM, { tabId, level }),
  tabFind: (tabId: string, text: string, forward?: boolean, matchCase?: boolean) =>
    ipcRenderer.invoke(IPC.TAB_FIND, { tabId, text, forward, matchCase }),
  tabStopFind: (tabId: string) => ipcRenderer.invoke(IPC.TAB_STOP_FIND, { tabId }),
  tabCaptureThumbnail: (tabId: string) => ipcRenderer.invoke(IPC.TAB_CAPTURE, { tabId }),
  tabDevTools: (tabId: string) => ipcRenderer.invoke(IPC.TAB_DEV_TOOLS, { tabId }),
  tabViewSource: (tabId: string) => ipcRenderer.invoke(IPC.TAB_VIEW_SOURCE, { tabId }),
  tabPrint: (tabId: string) => ipcRenderer.invoke(IPC.TAB_PRINT, { tabId }),

  // History
  historyGet: (limit?: number, offset?: number, query?: string) =>
    ipcRenderer.invoke(IPC.HISTORY_GET, { limit, offset, query }),
  historyAdd: (url: string, title: string, favicon?: string) =>
    ipcRenderer.invoke(IPC.HISTORY_ADD, { url, title, favicon }),
  historyDelete: (ids: string[]) => ipcRenderer.invoke(IPC.HISTORY_DELETE, { ids }),
  historyClear: (timeRange?: string) => ipcRenderer.invoke(IPC.HISTORY_CLEAR, { timeRange }),
  historySearch: (query: string) => ipcRenderer.invoke(IPC.HISTORY_SEARCH, { query }),

  // Bookmarks
  bookmarksGetAll: () => ipcRenderer.invoke(IPC.BOOKMARKS_GET_ALL),
  bookmarksAdd: (title: string, url: string, parentId: string | null, favicon?: string, isFolder?: boolean) =>
    ipcRenderer.invoke(IPC.BOOKMARKS_ADD, { title, url, parentId, favicon, isFolder }),
  bookmarksUpdate: (id: string, updates: any) => ipcRenderer.invoke(IPC.BOOKMARKS_UPDATE, { id, ...updates }),
  bookmarksDelete: (id: string) => ipcRenderer.invoke(IPC.BOOKMARKS_DELETE, { id }),
  bookmarksSearch: (query: string) => ipcRenderer.invoke(IPC.BOOKMARKS_SEARCH, { query }),
  bookmarksMove: (id: string, newParentId: string, sortOrder: number) =>
    ipcRenderer.invoke(IPC.BOOKMARKS_MOVE, { id, newParentId, sortOrder }),
  bookmarksImport: () => ipcRenderer.invoke(IPC.BOOKMARKS_IMPORT),
  bookmarksExport: () => ipcRenderer.invoke(IPC.BOOKMARKS_EXPORT),
  bookmarksIsBookmarked: (url: string) => ipcRenderer.invoke('bookmarks:is-bookmarked', { url }),
  bookmarksGetBarItems: () => ipcRenderer.invoke('bookmarks:get-bar-items'),

  // Downloads
  downloadsGetAll: () => ipcRenderer.invoke(IPC.DOWNLOADS_GET_ALL),
  downloadsPause: (id: string) => ipcRenderer.invoke(IPC.DOWNLOADS_PAUSE, { id }),
  downloadsResume: (id: string) => ipcRenderer.invoke(IPC.DOWNLOADS_RESUME, { id }),
  downloadsCancel: (id: string) => ipcRenderer.invoke(IPC.DOWNLOADS_CANCEL, { id }),
  downloadsOpenFile: (id: string) => ipcRenderer.invoke(IPC.DOWNLOADS_OPEN_FILE, { id }),
  downloadsOpenFolder: (id: string) => ipcRenderer.invoke(IPC.DOWNLOADS_OPEN_FOLDER, { id }),
  downloadsClear: () => ipcRenderer.invoke(IPC.DOWNLOADS_CLEAR),

  // Passwords
  passwordsGetAll: () => ipcRenderer.invoke(IPC.PASSWORDS_GET_ALL),
  passwordsAdd: (url: string, username: string, password: string) =>
    ipcRenderer.invoke(IPC.PASSWORDS_ADD, { url, username, password }),
  passwordsUpdate: (id: string, updates: any) => ipcRenderer.invoke(IPC.PASSWORDS_UPDATE, { id, ...updates }),
  passwordsDelete: (id: string) => ipcRenderer.invoke(IPC.PASSWORDS_DELETE, { id }),
  passwordsGenerate: () => ipcRenderer.invoke(IPC.PASSWORDS_GENERATE),

  // Settings
  settingsGet: () => ipcRenderer.invoke(IPC.SETTINGS_GET),
  settingsUpdate: (updates: any) => ipcRenderer.invoke(IPC.SETTINGS_UPDATE, updates),
  settingsReset: () => ipcRenderer.invoke(IPC.SETTINGS_RESET),

  // Privacy
  privacyClearData: (types: string[], timeRange: string) =>
    ipcRenderer.invoke(IPC.PRIVACY_CLEAR_DATA, { types, timeRange }),
  privacyGetPermissions: (hostname?: string) =>
    ipcRenderer.invoke(IPC.PRIVACY_GET_PERMISSIONS, { hostname }),
  privacySetPermission: (permission: any) => ipcRenderer.invoke(IPC.PRIVACY_SET_PERMISSION, permission),
  privacyGetCookies: (hostname?: string) => ipcRenderer.invoke(IPC.PRIVACY_GET_COOKIES, { hostname }),
  privacySetCookieRule: (rule: any) => ipcRenderer.invoke(IPC.PRIVACY_SET_COOKIE_RULE, rule),

  // Omnibox
  omniboxSuggest: (query: string) => ipcRenderer.invoke(IPC.OMNIBOX_SUGGEST, { query }),

  // System
  systemOpenExternal: (url: string) => ipcRenderer.invoke(IPC.SYSTEM_OPEN_EXTERNAL, { url }),
  systemGetVersion: () => ipcRenderer.invoke(IPC.SYSTEM_GET_VERSION),
  systemCheckUpdate: () => ipcRenderer.invoke(IPC.SYSTEM_CHECK_UPDATE),
  systemSelectFolder: () => ipcRenderer.invoke(IPC.SYSTEM_SELECT_FOLDER),
  systemSelectFile: (filters?: any) => ipcRenderer.invoke(IPC.SYSTEM_SELECT_FILE, { filters }),
  systemGetProcessInfo: () => ipcRenderer.invoke(IPC.SYSTEM_GET_PROCESS_INFO),

  // Session
  sessionSave: (data: any) => ipcRenderer.invoke(IPC.SESSION_SAVE, data),
  sessionRestore: () => ipcRenderer.invoke(IPC.SESSION_RESTORE),

  // QR Code
  qrGenerate: (url: string) => ipcRenderer.invoke(IPC.QR_GENERATE, { url }),

  // Frequent sites
  frequentSitesGet: (limit?: number) => ipcRenderer.invoke('frequent-sites:get', { limit }),

  // Generic invoke (for ad blocker, vpn, etc.)
  invoke: (channel: string, ...args: any[]) => ipcRenderer.invoke(channel, ...args),

  // Permission response
  permissionRespond: (allowed: boolean) => ipcRenderer.send(IPC.PERMISSION_RESPONSE, { allowed }),

  // Event listeners
  on: (channel: string, callback: (...args: any[]) => void) => {
    const subscription = (_event: any, ...args: any[]) => callback(...args);
    ipcRenderer.on(channel, subscription);
    return () => {
      ipcRenderer.removeListener(channel, subscription);
    };
  },

  once: (channel: string, callback: (...args: any[]) => void) => {
    ipcRenderer.once(channel, (_event, ...args) => callback(...args));
  },

  removeAllListeners: (channel: string) => {
    ipcRenderer.removeAllListeners(channel);
  },
};

contextBridge.exposeInMainWorld('electronAPI', electronAPI);

// Type declaration for renderer
export type ElectronAPI = typeof electronAPI;
