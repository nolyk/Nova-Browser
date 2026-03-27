import { create } from 'zustand';
import { v4 as uuidv4 } from 'uuid';
import { Tab, TabGroup, RecentlyClosedTab, DownloadItem, FindInPageResult, OmniboxSuggestion } from '../../shared/types';
import { NEW_TAB_URL, MAX_RECENTLY_CLOSED, ZOOM_DEFAULT, ZOOM_LEVELS, INTERNAL_PAGES } from '../../shared/constants';

interface BrowserState {
  // Tabs
  tabs: Tab[];
  activeTabId: string;
  tabGroups: TabGroup[];
  recentlyClosed: RecentlyClosedTab[];
  tabOrder: string[];

  // UI State
  isIncognito: boolean;
  showBookmarksBar: boolean;
  showStatusBar: boolean;
  showFindBar: boolean;
  showDownloadShelf: boolean;
  showSidebar: boolean;
  sidebarPanel: 'bookmarks' | 'history' | 'downloads' | null;
  hoveredLink: string;
  isFullScreen: boolean;
  isMaximized: boolean;

  // Find
  findText: string;
  findResult: FindInPageResult | null;
  findMatchCase: boolean;

  // Downloads
  downloads: DownloadItem[];
  activeDownloads: number;

  // Omnibox
  omniboxFocused: boolean;
  omniboxText: string;
  omniboxSuggestions: OmniboxSuggestion[];

  // Navigation page (for internal pages)
  internalPage: string | null;

  // Actions
  createTab: (url?: string, active?: boolean) => string;
  closeTab: (tabId: string) => void;
  activateTab: (tabId: string) => void;
  updateTab: (tabId: string, updates: Partial<Tab>) => void;
  moveTab: (fromIndex: number, toIndex: number) => void;
  pinTab: (tabId: string) => void;
  unpinTab: (tabId: string) => void;
  muteTab: (tabId: string) => void;
  duplicateTab: (tabId: string) => void;
  reopenLastClosed: () => RecentlyClosedTab | null;
  closeOtherTabs: (tabId: string) => void;
  closeTabsToRight: (tabId: string) => void;

  // Tab Groups
  createTabGroup: (name: string, color: string, tabIds: string[]) => void;
  updateTabGroup: (groupId: string, updates: Partial<TabGroup>) => void;
  removeTabGroup: (groupId: string) => void;

  // UI Actions
  setShowBookmarksBar: (show: boolean) => void;
  setShowStatusBar: (show: boolean) => void;
  setShowFindBar: (show: boolean) => void;
  setShowDownloadShelf: (show: boolean) => void;
  setShowSidebar: (show: boolean, panel?: string) => void;
  setHoveredLink: (url: string) => void;
  setIsFullScreen: (fs: boolean) => void;
  setIsMaximized: (max: boolean) => void;
  setIsIncognito: (incognito: boolean) => void;

  // Find Actions
  setFindText: (text: string) => void;
  setFindResult: (result: FindInPageResult | null) => void;
  setFindMatchCase: (matchCase: boolean) => void;

  // Download Actions
  addDownload: (download: DownloadItem) => void;
  updateDownload: (id: string, updates: Partial<DownloadItem>) => void;
  setDownloads: (downloads: DownloadItem[]) => void;

  // Omnibox Actions
  setOmniboxFocused: (focused: boolean) => void;
  setOmniboxText: (text: string) => void;
  setOmniboxSuggestions: (suggestions: OmniboxSuggestion[]) => void;

  // Internal page
  setInternalPage: (page: string | null) => void;

  // Zoom
  zoomIn: (tabId: string) => void;
  zoomOut: (tabId: string) => void;
  resetZoom: (tabId: string) => void;

  // Helpers
  getActiveTab: () => Tab | undefined;
  getTabById: (id: string) => Tab | undefined;
  getPinnedTabs: () => Tab[];
  getUnpinnedTabs: () => Tab[];
}

export const useBrowserStore = create<BrowserState>((set, get) => ({
  tabs: [],
  activeTabId: '',
  tabGroups: [],
  recentlyClosed: [],
  tabOrder: [],

  isIncognito: false,
  showBookmarksBar: true,
  showStatusBar: true,
  showFindBar: false,
  showDownloadShelf: false,
  showSidebar: false,
  sidebarPanel: null,
  hoveredLink: '',
  isFullScreen: false,
  isMaximized: false,

  findText: '',
  findResult: null,
  findMatchCase: false,

  downloads: [],
  activeDownloads: 0,

  omniboxFocused: false,
  omniboxText: '',
  omniboxSuggestions: [],

  internalPage: null,

  createTab: (url?: string, active: boolean = true) => {
    const id = uuidv4();
    const tabUrl = url || NEW_TAB_URL;
    const isInternal = INTERNAL_PAGES.some(p => tabUrl.startsWith(p));

    const newTab: Tab = {
      id,
      url: tabUrl,
      title: isInternal ? 'New Tab' : tabUrl,
      favicon: '',
      isLoading: !isInternal,
      isActive: active,
      isPinned: false,
      isMuted: false,
      isAudible: false,
      isCrashed: false,
      canGoBack: false,
      canGoForward: false,
      zoomLevel: ZOOM_DEFAULT,
      groupId: null,
      isLazyLoaded: false,
      lastAccessed: Date.now(),
      thumbnailDataUrl: '',
      securityStatus: isInternal ? 'internal' : 'secure',
      certificateInfo: null,
    };

    set(state => {
      const updatedTabs = state.tabs.map(t => ({ ...t, isActive: active ? false : t.isActive }));
      return {
        tabs: [...updatedTabs, newTab],
        activeTabId: active ? id : state.activeTabId,
        tabOrder: [...state.tabOrder, id],
      };
    });

    return id;
  },

  closeTab: (tabId: string) => {
    const state = get();
    const tabIndex = state.tabs.findIndex(t => t.id === tabId);
    if (tabIndex === -1) return;

    const tab = state.tabs[tabIndex];

    // Add to recently closed
    const recentlyClosed = [
      { tab, closedAt: Date.now(), index: tabIndex },
      ...state.recentlyClosed,
    ].slice(0, MAX_RECENTLY_CLOSED);

    const newTabs = state.tabs.filter(t => t.id !== tabId);
    const newOrder = state.tabOrder.filter(id => id !== tabId);

    // If closing active tab, activate adjacent
    let newActiveId = state.activeTabId;
    if (state.activeTabId === tabId && newTabs.length > 0) {
      const nextIndex = Math.min(tabIndex, newTabs.length - 1);
      newActiveId = newTabs[nextIndex].id;
      newTabs[nextIndex] = { ...newTabs[nextIndex], isActive: true };
    }

    // If no tabs left, create a new one
    if (newTabs.length === 0) {
      const id = uuidv4();
      const newTab: Tab = {
        id,
        url: NEW_TAB_URL,
        title: 'New Tab',
        favicon: '',
        isLoading: false,
        isActive: true,
        isPinned: false,
        isMuted: false,
        isAudible: false,
        isCrashed: false,
        canGoBack: false,
        canGoForward: false,
        zoomLevel: ZOOM_DEFAULT,
        groupId: null,
        isLazyLoaded: false,
        lastAccessed: Date.now(),
        thumbnailDataUrl: '',
        securityStatus: 'internal',
        certificateInfo: null,
      };
      set({ tabs: [newTab], activeTabId: id, tabOrder: [id], recentlyClosed });
      return;
    }

    set({ tabs: newTabs, activeTabId: newActiveId, tabOrder: newOrder, recentlyClosed });
  },

  activateTab: (tabId: string) => {
    set(state => ({
      tabs: state.tabs.map(t => ({
        ...t,
        isActive: t.id === tabId,
        lastAccessed: t.id === tabId ? Date.now() : t.lastAccessed,
      })),
      activeTabId: tabId,
    }));
  },

  updateTab: (tabId: string, updates: Partial<Tab>) => {
    set(state => ({
      tabs: state.tabs.map(t => t.id === tabId ? { ...t, ...updates } : t),
    }));
  },

  moveTab: (fromIndex: number, toIndex: number) => {
    set(state => {
      const newTabs = [...state.tabs];
      const [moved] = newTabs.splice(fromIndex, 1);
      newTabs.splice(toIndex, 0, moved);
      return { tabs: newTabs, tabOrder: newTabs.map(t => t.id) };
    });
  },

  pinTab: (tabId: string) => {
    set(state => {
      const tabs = state.tabs.map(t => t.id === tabId ? { ...t, isPinned: true } : t);
      // Move pinned tabs to the left
      const pinned = tabs.filter(t => t.isPinned);
      const unpinned = tabs.filter(t => !t.isPinned);
      return { tabs: [...pinned, ...unpinned] };
    });
  },

  unpinTab: (tabId: string) => {
    set(state => {
      const tabs = state.tabs.map(t => t.id === tabId ? { ...t, isPinned: false } : t);
      const pinned = tabs.filter(t => t.isPinned);
      const unpinned = tabs.filter(t => !t.isPinned);
      return { tabs: [...pinned, ...unpinned] };
    });
  },

  muteTab: (tabId: string) => {
    set(state => ({
      tabs: state.tabs.map(t => t.id === tabId ? { ...t, isMuted: !t.isMuted } : t),
    }));
  },

  duplicateTab: (tabId: string) => {
    const tab = get().tabs.find(t => t.id === tabId);
    if (tab) {
      get().createTab(tab.url, true);
    }
  },

  reopenLastClosed: () => {
    const state = get();
    if (state.recentlyClosed.length === 0) return null;

    const [last, ...rest] = state.recentlyClosed;
    const newId = uuidv4();
    const restoredTab: Tab = {
      ...last.tab,
      id: newId,
      isActive: true,
      isLoading: true,
      isCrashed: false,
      lastAccessed: Date.now(),
    };

    set(state2 => ({
      tabs: [...state2.tabs.map(t => ({ ...t, isActive: false })), restoredTab],
      activeTabId: newId,
      tabOrder: [...state2.tabOrder, newId],
      recentlyClosed: rest,
    }));

    return last;
  },

  closeOtherTabs: (tabId: string) => {
    const state = get();
    const closedTabs = state.tabs.filter(t => t.id !== tabId && !t.isPinned);
    const recentlyClosed = [
      ...closedTabs.map((tab, i) => ({ tab, closedAt: Date.now(), index: i })),
      ...state.recentlyClosed,
    ].slice(0, MAX_RECENTLY_CLOSED);

    set(state2 => ({
      tabs: state2.tabs.filter(t => t.id === tabId || t.isPinned).map(t => ({
        ...t,
        isActive: t.id === tabId,
      })),
      activeTabId: tabId,
      recentlyClosed,
    }));
  },

  closeTabsToRight: (tabId: string) => {
    const state = get();
    const index = state.tabs.findIndex(t => t.id === tabId);
    if (index === -1) return;

    const closedTabs = state.tabs.slice(index + 1).filter(t => !t.isPinned);
    const recentlyClosed = [
      ...closedTabs.map((tab, i) => ({ tab, closedAt: Date.now(), index: index + 1 + i })),
      ...state.recentlyClosed,
    ].slice(0, MAX_RECENTLY_CLOSED);

    set(state2 => ({
      tabs: state2.tabs.slice(0, index + 1),
      recentlyClosed,
    }));
  },

  // Tab Groups
  createTabGroup: (name, color, tabIds) => {
    const id = uuidv4();
    set(state => ({
      tabGroups: [...state.tabGroups, { id, name, color, collapsed: false, tabIds }],
      tabs: state.tabs.map(t => tabIds.includes(t.id) ? { ...t, groupId: id } : t),
    }));
  },

  updateTabGroup: (groupId, updates) => {
    set(state => ({
      tabGroups: state.tabGroups.map(g => g.id === groupId ? { ...g, ...updates } : g),
    }));
  },

  removeTabGroup: (groupId) => {
    set(state => ({
      tabGroups: state.tabGroups.filter(g => g.id !== groupId),
      tabs: state.tabs.map(t => t.groupId === groupId ? { ...t, groupId: null } : t),
    }));
  },

  // UI Actions
  setShowBookmarksBar: (show) => set({ showBookmarksBar: show }),
  setShowStatusBar: (show) => set({ showStatusBar: show }),
  setShowFindBar: (show) => set({ showFindBar: show, findText: show ? get().findText : '', findResult: null }),
  setShowDownloadShelf: (show) => set({ showDownloadShelf: show }),
  setShowSidebar: (show, panel) => set({ showSidebar: show, sidebarPanel: panel as any || null }),
  setHoveredLink: (url) => set({ hoveredLink: url }),
  setIsFullScreen: (fs) => set({ isFullScreen: fs }),
  setIsMaximized: (max) => set({ isMaximized: max }),
  setIsIncognito: (incognito) => set({ isIncognito: incognito }),

  // Find Actions
  setFindText: (text) => set({ findText: text }),
  setFindResult: (result) => set({ findResult: result }),
  setFindMatchCase: (matchCase) => set({ findMatchCase: matchCase }),

  // Download Actions
  addDownload: (download) => {
    set(state => ({
      downloads: [download, ...state.downloads],
      activeDownloads: state.activeDownloads + 1,
      showDownloadShelf: true,
    }));
  },

  updateDownload: (id, updates) => {
    set(state => {
      const downloads = state.downloads.map(d => d.id === id ? { ...d, ...updates } : d);
      const activeDownloads = downloads.filter(d => d.state === 'progressing').length;
      return { downloads, activeDownloads };
    });
  },

  setDownloads: (downloads) => {
    set({
      downloads,
      activeDownloads: downloads.filter(d => d.state === 'progressing').length,
    });
  },

  // Omnibox Actions
  setOmniboxFocused: (focused) => set({ omniboxFocused: focused }),
  setOmniboxText: (text) => set({ omniboxText: text }),
  setOmniboxSuggestions: (suggestions) => set({ omniboxSuggestions: suggestions }),

  // Internal page
  setInternalPage: (page) => set({ internalPage: page }),

  // Zoom
  zoomIn: (tabId) => {
    set(state => ({
      tabs: state.tabs.map(t => {
        if (t.id !== tabId) return t;
        const currentIdx = ZOOM_LEVELS.indexOf(t.zoomLevel);
        const nextIdx = Math.min(currentIdx + 1, ZOOM_LEVELS.length - 1);
        return { ...t, zoomLevel: ZOOM_LEVELS[nextIdx >= 0 ? nextIdx : ZOOM_LEVELS.indexOf(ZOOM_DEFAULT) + 1] };
      }),
    }));
  },

  zoomOut: (tabId) => {
    set(state => ({
      tabs: state.tabs.map(t => {
        if (t.id !== tabId) return t;
        const currentIdx = ZOOM_LEVELS.indexOf(t.zoomLevel);
        const nextIdx = Math.max(currentIdx - 1, 0);
        return { ...t, zoomLevel: ZOOM_LEVELS[nextIdx >= 0 ? nextIdx : ZOOM_LEVELS.indexOf(ZOOM_DEFAULT) - 1] };
      }),
    }));
  },

  resetZoom: (tabId) => {
    set(state => ({
      tabs: state.tabs.map(t => t.id === tabId ? { ...t, zoomLevel: ZOOM_DEFAULT } : t),
    }));
  },

  // Helpers
  getActiveTab: () => get().tabs.find(t => t.id === get().activeTabId),
  getTabById: (id) => get().tabs.find(t => t.id === id),
  getPinnedTabs: () => get().tabs.filter(t => t.isPinned),
  getUnpinnedTabs: () => get().tabs.filter(t => !t.isPinned),
}));
