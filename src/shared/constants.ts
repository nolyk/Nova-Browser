// ============================================================
// NovaBrowser Constants
// ============================================================

export const APP_NAME = 'NovaBrowser';
export const APP_VERSION = '1.0.0';

// Default URLs
export const DEFAULT_HOME_URL = 'nova://newtab';
export const NEW_TAB_URL = 'nova://newtab';
export const SETTINGS_URL = 'nova://settings';
export const HISTORY_URL = 'nova://history';
export const DOWNLOADS_URL = 'nova://downloads';
export const BOOKMARKS_URL = 'nova://bookmarks';
export const PASSWORDS_URL = 'nova://passwords';
export const TASK_MANAGER_URL = 'nova://task-manager';

export const INTERNAL_PAGES = [
  NEW_TAB_URL,
  SETTINGS_URL,
  HISTORY_URL,
  DOWNLOADS_URL,
  BOOKMARKS_URL,
  PASSWORDS_URL,
  TASK_MANAGER_URL,
];

// Search Engine Templates
export const SEARCH_ENGINES = {
  google: {
    name: 'Google',
    keyword: 'google',
    urlTemplate: 'https://www.google.com/search?q=%s',
    suggestTemplate: 'https://suggestqueries.google.com/complete/search?client=chrome&q=%s',
    faviconUrl: 'https://www.google.com/favicon.ico',
  },
  bing: {
    name: 'Bing',
    keyword: 'bing',
    urlTemplate: 'https://www.bing.com/search?q=%s',
    suggestTemplate: 'https://api.bing.com/osjson.aspx?query=%s',
    faviconUrl: 'https://www.bing.com/favicon.ico',
  },
  duckduckgo: {
    name: 'DuckDuckGo',
    keyword: 'ddg',
    urlTemplate: 'https://duckduckgo.com/?q=%s',
    suggestTemplate: 'https://duckduckgo.com/ac/?q=%s&type=list',
    faviconUrl: 'https://duckduckgo.com/favicon.ico',
  },
  yahoo: {
    name: 'Yahoo',
    keyword: 'yahoo',
    urlTemplate: 'https://search.yahoo.com/search?p=%s',
    suggestTemplate: 'https://search.yahoo.com/sugg/gossip/gossip-us-ura/?command=%s&output=sd1',
    faviconUrl: 'https://www.yahoo.com/favicon.ico',
  },
  yandex: {
    name: 'Yandex',
    keyword: 'yandex',
    urlTemplate: 'https://yandex.com/search/?text=%s',
    suggestTemplate: 'https://suggest.yandex.com/suggest-ff.cgi?part=%s',
    faviconUrl: 'https://yandex.com/favicon.ico',
  },
} as const;

// Default Settings
export const DEFAULT_SETTINGS = {
  theme: 'system' as const,
  accentColor: '#4285F4',
  fontSize: 'medium' as const,
  defaultZoom: 100,
  showBookmarksBar: true,
  showHomeButton: true,
  showStatusBar: true,
  densityMode: 'normal' as const,
  customCss: '',

  defaultSearchEngine: 'google' as const,
  customSearchEngines: [],

  blockThirdPartyCookies: false,
  doNotTrack: false,
  httpsOnlyMode: false,
  adBlockerEnabled: true,
  popupBlockerEnabled: true,
  safeBrowsingEnabled: true,

  defaultDownloadPath: '',
  askBeforeDownloading: false,

  hardwareAcceleration: true,
  proxySettings: {
    mode: 'system' as const,
    httpProxy: '',
    httpsProxy: '',
    noProxy: '',
  },
  startupBehavior: 'new-tab' as const,
  startupPages: [],

  language: 'en',

  homePage: NEW_TAB_URL,
  newTabPage: 'default' as const,
  newTabCustomUrl: '',
  newTabWallpaper: '',
};

// Keyboard Shortcuts
export const KEYBOARD_SHORTCUTS = {
  NEW_TAB: 'CmdOrCtrl+T',
  CLOSE_TAB: 'CmdOrCtrl+W',
  REOPEN_TAB: 'CmdOrCtrl+Shift+T',
  NEXT_TAB: 'CmdOrCtrl+Tab',
  PREV_TAB: 'CmdOrCtrl+Shift+Tab',
  FOCUS_ADDRESSBAR: 'CmdOrCtrl+L',
  BOOKMARK_PAGE: 'CmdOrCtrl+D',
  HISTORY: 'CmdOrCtrl+H',
  DOWNLOADS: 'CmdOrCtrl+J',
  FIND: 'CmdOrCtrl+F',
  PRINT: 'CmdOrCtrl+P',
  RELOAD: 'CmdOrCtrl+R',
  HARD_RELOAD: 'CmdOrCtrl+Shift+R',
  CLEAR_DATA: 'CmdOrCtrl+Shift+Delete',
  INCOGNITO: 'CmdOrCtrl+Shift+N',
  NEW_WINDOW: 'CmdOrCtrl+N',
  FULLSCREEN: 'F11',
  DEV_TOOLS: 'F12',
  ZOOM_RESET: 'CmdOrCtrl+0',
  ZOOM_IN: 'CmdOrCtrl+=',
  ZOOM_OUT: 'CmdOrCtrl+-',
  TOGGLE_BOOKMARKS_BAR: 'CmdOrCtrl+Shift+B',
  BOOKMARKS_MANAGER: 'CmdOrCtrl+Shift+O',
  TASK_MANAGER: 'Shift+Escape',
  VIEW_SOURCE: 'CmdOrCtrl+U',
  JS_CONSOLE: 'CmdOrCtrl+Shift+J',
};

// Tab Constants
export const TAB_MIN_WIDTH = 60;
export const TAB_MAX_WIDTH = 240;
export const TAB_PINNED_WIDTH = 40;
export const MAX_RECENTLY_CLOSED = 25;

// Zoom Levels
export const ZOOM_LEVELS = [25, 33, 50, 67, 75, 80, 90, 100, 110, 125, 150, 175, 200, 250, 300, 400, 500];
export const ZOOM_DEFAULT = 100;
export const ZOOM_MIN = 25;
export const ZOOM_MAX = 500;
export const ZOOM_STEP = 10;

// Font Size Mapping
export const FONT_SIZE_MAP = {
  'very-small': 12,
  'small': 14,
  'medium': 16,
  'large': 18,
  'very-large': 20,
};

// Error Pages
export const ERROR_PAGES = {
  DNS_FAILURE: 'This site can\'t be reached',
  CONNECTION_REFUSED: 'Connection refused',
  CONNECTION_TIMED_OUT: 'Connection timed out',
  SSL_ERROR: 'Your connection is not private',
  NOT_FOUND: 'Page not found (404)',
  NETWORK_ERROR: 'No internet connection',
  CRASHED: 'This page has crashed',
};

// Download Constants
export const DANGEROUS_FILE_EXTENSIONS = [
  '.exe', '.msi', '.bat', '.cmd', '.com', '.scr', '.pif',
  '.vbs', '.js', '.wsh', '.wsf', '.ps1', '.reg',
];

// Database
export const DB_NAME = 'novabrowser.db';

// IPC Channels
export const IPC = {
  // Tab
  TAB_CREATE: 'tab:create',
  TAB_CLOSE: 'tab:close',
  TAB_ACTIVATE: 'tab:activate',
  TAB_NAVIGATE: 'tab:navigate',
  TAB_RELOAD: 'tab:reload',
  TAB_STOP: 'tab:stop',
  TAB_GO_BACK: 'tab:go-back',
  TAB_GO_FORWARD: 'tab:go-forward',
  TAB_MUTE: 'tab:mute',
  TAB_PIN: 'tab:pin',
  TAB_DUPLICATE: 'tab:duplicate',
  TAB_ZOOM: 'tab:zoom',
  TAB_FIND: 'tab:find',
  TAB_STOP_FIND: 'tab:stop-find',
  TAB_CAPTURE: 'tab:capture-thumbnail',
  TAB_DEV_TOOLS: 'tab:dev-tools',
  TAB_VIEW_SOURCE: 'tab:view-source',
  TAB_PRINT: 'tab:print',
  TAB_UPDATED: 'tab:updated',
  TAB_FAVICON: 'tab:favicon-updated',
  TAB_TITLE: 'tab:title-updated',
  TAB_LOADING: 'tab:loading-changed',
  TAB_URL: 'tab:url-changed',
  TAB_NAV_STATE: 'tab:navigation-state',
  TAB_CERTIFICATE: 'tab:certificate-info',
  TAB_CRASHED: 'tab:crashed',
  TAB_AUDIO: 'tab:audio-state',
  TAB_FIND_RESULT: 'tab:find-result',

  // Bookmarks
  BOOKMARKS_GET_ALL: 'bookmarks:get-all',
  BOOKMARKS_ADD: 'bookmarks:add',
  BOOKMARKS_UPDATE: 'bookmarks:update',
  BOOKMARKS_DELETE: 'bookmarks:delete',
  BOOKMARKS_IMPORT: 'bookmarks:import',
  BOOKMARKS_EXPORT: 'bookmarks:export',
  BOOKMARKS_SEARCH: 'bookmarks:search',
  BOOKMARKS_MOVE: 'bookmarks:move',

  // History
  HISTORY_GET: 'history:get',
  HISTORY_ADD: 'history:add',
  HISTORY_DELETE: 'history:delete',
  HISTORY_CLEAR: 'history:clear',
  HISTORY_SEARCH: 'history:search',

  // Downloads
  DOWNLOADS_GET_ALL: 'downloads:get-all',
  DOWNLOADS_PAUSE: 'downloads:pause',
  DOWNLOADS_RESUME: 'downloads:resume',
  DOWNLOADS_CANCEL: 'downloads:cancel',
  DOWNLOADS_OPEN_FILE: 'downloads:open-file',
  DOWNLOADS_OPEN_FOLDER: 'downloads:open-folder',
  DOWNLOADS_CLEAR: 'downloads:clear',
  DOWNLOADS_UPDATED: 'downloads:updated',
  DOWNLOADS_NEW: 'downloads:new',

  // Passwords
  PASSWORDS_GET_ALL: 'passwords:get-all',
  PASSWORDS_ADD: 'passwords:add',
  PASSWORDS_UPDATE: 'passwords:update',
  PASSWORDS_DELETE: 'passwords:delete',
  PASSWORDS_GENERATE: 'passwords:generate',

  // Settings
  SETTINGS_GET: 'settings:get',
  SETTINGS_UPDATE: 'settings:update',
  SETTINGS_RESET: 'settings:reset',
  SETTINGS_CHANGED: 'settings:changed',

  // Window
  WINDOW_MINIMIZE: 'window:minimize',
  WINDOW_MAXIMIZE: 'window:maximize',
  WINDOW_UNMAXIMIZE: 'window:unmaximize',
  WINDOW_CLOSE: 'window:close',
  WINDOW_NEW: 'window:new',
  WINDOW_FULLSCREEN: 'window:fullscreen',
  WINDOW_MAXIMIZED_STATE: 'window:maximized-state',
  WINDOW_IS_MAXIMIZED: 'window:is-maximized',

  // Privacy
  PRIVACY_CLEAR_DATA: 'privacy:clear-data',
  PRIVACY_GET_PERMISSIONS: 'privacy:get-permissions',
  PRIVACY_SET_PERMISSION: 'privacy:set-permission',
  PRIVACY_GET_COOKIES: 'privacy:get-cookies',
  PRIVACY_SET_COOKIE_RULE: 'privacy:set-cookie-rule',

  // Omnibox
  OMNIBOX_SUGGEST: 'omnibox:suggest',

  // System
  SYSTEM_GET_PROCESS_INFO: 'system:get-process-info',
  SYSTEM_OPEN_EXTERNAL: 'system:open-external',
  SYSTEM_GET_VERSION: 'system:get-app-version',
  SYSTEM_CHECK_UPDATE: 'system:check-update',
  SYSTEM_SELECT_FOLDER: 'system:select-folder',
  SYSTEM_SELECT_FILE: 'system:select-file',

  // Session
  SESSION_SAVE: 'session:save',
  SESSION_RESTORE: 'session:restore',

  // QR Code
  QR_GENERATE: 'qr:generate',

  // Context Menu
  CONTEXT_MENU_SHOW: 'context-menu:show',
  CONTEXT_MENU_ACTION: 'context-menu:action',

  // Permissions dialog
  PERMISSION_REQUEST: 'permission:request',
  PERMISSION_RESPONSE: 'permission:response',
} as const;

// Bookmark special folder IDs
export const BOOKMARK_ROOT_ID = 'root';
export const BOOKMARK_BAR_ID = 'bookmarks-bar';
export const BOOKMARK_OTHER_ID = 'other-bookmarks';

// Languages
export const SUPPORTED_LANGUAGES = [
  { code: 'en', name: 'English' },
  { code: 'es', name: 'Español' },
  { code: 'fr', name: 'Français' },
  { code: 'de', name: 'Deutsch' },
  { code: 'it', name: 'Italiano' },
  { code: 'pt', name: 'Português' },
  { code: 'ru', name: 'Русский' },
  { code: 'zh', name: '中文' },
  { code: 'ja', name: '日本語' },
  { code: 'ko', name: '한국어' },
  { code: 'ar', name: 'العربية' },
  { code: 'hi', name: 'हिन्दी' },
  { code: 'tr', name: 'Türkçe' },
];

// Encryption
export const ENCRYPTION_ALGORITHM = 'AES-CBC';
export const ENCRYPTION_KEY_LENGTH = 256;
export const ENCRYPTION_IV_LENGTH = 16;
