// ============================================================
// NovaBrowser Shared Types
// ============================================================

// --- Tab Types ---
export interface Tab {
  id: string;
  url: string;
  title: string;
  favicon: string;
  isLoading: boolean;
  isActive: boolean;
  isPinned: boolean;
  isMuted: boolean;
  isAudible: boolean;
  isCrashed: boolean;
  canGoBack: boolean;
  canGoForward: boolean;
  zoomLevel: number;
  groupId: string | null;
  isLazyLoaded: boolean;
  lastAccessed: number;
  thumbnailDataUrl: string;
  securityStatus: SecurityStatus;
  certificateInfo: CertificateInfo | null;
}

export interface TabGroup {
  id: string;
  name: string;
  color: string;
  collapsed: boolean;
  tabIds: string[];
}

export interface RecentlyClosedTab {
  tab: Tab;
  closedAt: number;
  index: number;
}

// --- Security ---
export type SecurityStatus = 'secure' | 'insecure' | 'warning' | 'internal';

export interface CertificateInfo {
  issuer: string;
  subject: string;
  validFrom: string;
  validTo: string;
  fingerprint: string;
  serialNumber: string;
}

// --- Bookmark Types ---
export interface Bookmark {
  id: string;
  title: string;
  url: string;
  favicon: string;
  parentId: string | null;
  isFolder: boolean;
  children?: Bookmark[];
  dateAdded: number;
  dateModified: number;
  sortOrder: number;
}

// --- History Types ---
export interface HistoryEntry {
  id: string;
  url: string;
  title: string;
  favicon: string;
  visitTime: number;
  visitCount: number;
}

export interface HistoryGroup {
  date: string;
  entries: HistoryEntry[];
}

// --- Download Types ---
export type DownloadState = 'progressing' | 'completed' | 'cancelled' | 'paused' | 'failed';

export interface DownloadItem {
  id: string;
  url: string;
  filename: string;
  savePath: string;
  totalBytes: number;
  receivedBytes: number;
  state: DownloadState;
  startTime: number;
  endTime: number | null;
  speed: number;
  paused: boolean;
  canResume: boolean;
  mimeType: string;
  isDangerous: boolean;
}

// --- Password Types ---
export interface SavedPassword {
  id: string;
  url: string;
  hostname: string;
  username: string;
  password: string; // encrypted
  dateCreated: number;
  dateLastUsed: number;
}

export interface AutofillAddress {
  id: string;
  name: string;
  street: string;
  city: string;
  state: string;
  zip: string;
  country: string;
  phone: string;
  email: string;
}

export interface AutofillCreditCard {
  id: string;
  cardholderName: string;
  cardNumber: string; // encrypted
  expiryMonth: string;
  expiryYear: string;
  dateCreated: number;
}

// --- Settings Types ---
export interface BrowserSettings {
  // Appearance
  theme: 'light' | 'dark' | 'system';
  accentColor: string;
  fontSize: 'very-small' | 'small' | 'medium' | 'large' | 'very-large';
  defaultZoom: number;
  showBookmarksBar: boolean;
  showHomeButton: boolean;
  showStatusBar: boolean;
  densityMode: 'compact' | 'normal';
  customCss: string;

  // Search
  defaultSearchEngine: SearchEngine;
  customSearchEngines: SearchEngineConfig[];

  // Privacy
  blockThirdPartyCookies: boolean;
  doNotTrack: boolean;
  httpsOnlyMode: boolean;
  adBlockerEnabled: boolean;
  popupBlockerEnabled: boolean;
  safeBrowsingEnabled: boolean;

  // Downloads
  defaultDownloadPath: string;
  askBeforeDownloading: boolean;

  // System
  hardwareAcceleration: boolean;
  proxySettings: ProxySettings;
  startupBehavior: StartupBehavior;
  startupPages: string[];

  // Language
  language: string;

  // Home
  homePage: string;
  newTabPage: 'default' | 'blank' | 'custom';
  newTabCustomUrl: string;
  newTabWallpaper: string;
}

export type SearchEngine = 'google' | 'bing' | 'duckduckgo' | 'yahoo' | 'yandex' | 'custom';

export interface SearchEngineConfig {
  id: string;
  name: string;
  keyword: string;
  urlTemplate: string;
  faviconUrl: string;
}

export interface ProxySettings {
  mode: 'direct' | 'system' | 'manual';
  httpProxy: string;
  httpsProxy: string;
  noProxy: string;
}

export type StartupBehavior = 'new-tab' | 'restore-session' | 'specific-pages';

// --- Permission Types ---
export type PermissionType = 'camera' | 'microphone' | 'geolocation' | 'notifications' | 'clipboard-read' | 'autoplay';

export interface SitePermission {
  id: string;
  hostname: string;
  permission: PermissionType;
  allowed: boolean;
  dateSet: number;
}

export interface CookieRule {
  id: string;
  hostname: string;
  allowed: boolean;
}

// --- Window Types ---
export interface WindowState {
  x: number;
  y: number;
  width: number;
  height: number;
  isMaximized: boolean;
  isFullScreen: boolean;
}

export interface BrowserWindow {
  id: string;
  tabs: Tab[];
  activeTabId: string;
  isIncognito: boolean;
  windowState: WindowState;
}

// --- Session Types ---
export interface SessionData {
  windows: BrowserWindow[];
  lastSaved: number;
}

// --- Context Menu ---
export type ContextMenuTarget = 'page' | 'link' | 'image' | 'selection' | 'input' | 'video' | 'audio';

export interface ContextMenuParams {
  x: number;
  y: number;
  targetType: ContextMenuTarget;
  linkUrl?: string;
  linkText?: string;
  imageUrl?: string;
  selectedText?: string;
  pageUrl: string;
  frameUrl?: string;
  isEditable: boolean;
  canUndo: boolean;
  canRedo: boolean;
  canCut: boolean;
  canCopy: boolean;
  canPaste: boolean;
  canSelectAll: boolean;
}

// --- Find on Page ---
export interface FindInPageResult {
  activeMatchOrdinal: number;
  matches: number;
  finalUpdate: boolean;
}

// --- Task Manager ---
export interface ProcessInfo {
  pid: number;
  tabId: string;
  title: string;
  type: 'tab' | 'extension' | 'browser' | 'gpu';
  cpu: number;
  memory: number;
  network: number;
}

// --- IPC Channel Types ---
export interface IpcChannels {
  // Tab management
  'tab:create': { url?: string; active?: boolean };
  'tab:close': { tabId: string };
  'tab:activate': { tabId: string };
  'tab:navigate': { tabId: string; url: string };
  'tab:reload': { tabId: string; hard?: boolean };
  'tab:stop': { tabId: string };
  'tab:go-back': { tabId: string };
  'tab:go-forward': { tabId: string };
  'tab:mute': { tabId: string; muted: boolean };
  'tab:pin': { tabId: string; pinned: boolean };
  'tab:duplicate': { tabId: string };
  'tab:zoom': { tabId: string; level: number };
  'tab:find': { tabId: string; text: string; forward?: boolean; matchCase?: boolean };
  'tab:stop-find': { tabId: string };
  'tab:capture-thumbnail': { tabId: string };
  'tab:dev-tools': { tabId: string };
  'tab:view-source': { tabId: string };
  'tab:print': { tabId: string };

  // Bookmarks
  'bookmarks:get-all': void;
  'bookmarks:add': { title: string; url: string; parentId: string | null };
  'bookmarks:update': { id: string; title?: string; url?: string; parentId?: string };
  'bookmarks:delete': { id: string };
  'bookmarks:import': { filePath: string };
  'bookmarks:export': { filePath: string };
  'bookmarks:search': { query: string };

  // History
  'history:get': { limit?: number; offset?: number; query?: string };
  'history:delete': { ids: string[] };
  'history:clear': { timeRange?: 'hour' | 'day' | 'week' | 'month' | 'all' };
  'history:search': { query: string };

  // Downloads
  'downloads:get-all': void;
  'downloads:pause': { id: string };
  'downloads:resume': { id: string };
  'downloads:cancel': { id: string };
  'downloads:open-file': { id: string };
  'downloads:open-folder': { id: string };
  'downloads:clear': void;

  // Passwords
  'passwords:get-all': void;
  'passwords:add': { url: string; username: string; password: string };
  'passwords:update': { id: string; username?: string; password?: string };
  'passwords:delete': { id: string };
  'passwords:generate': void;

  // Settings
  'settings:get': void;
  'settings:update': Partial<BrowserSettings>;
  'settings:reset': void;

  // Window
  'window:minimize': void;
  'window:maximize': void;
  'window:close': void;
  'window:new': { incognito?: boolean };
  'window:fullscreen': { enabled: boolean };

  // Privacy
  'privacy:clear-data': { types: string[]; timeRange: string };
  'privacy:get-permissions': { hostname?: string };
  'privacy:set-permission': SitePermission;
  'privacy:get-cookies': { hostname?: string };
  'privacy:set-cookie-rule': CookieRule;

  // System
  'system:get-process-info': void;
  'system:open-external': { url: string };
  'system:get-app-version': void;
  'system:check-update': void;
}

// --- New Tab Page ---
export interface FrequentSite {
  url: string;
  title: string;
  favicon: string;
  visitCount: number;
}

// --- Omnibox Suggestion ---
export interface OmniboxSuggestion {
  type: 'history' | 'bookmark' | 'search' | 'url';
  title: string;
  url: string;
  favicon?: string;
  description?: string;
}
