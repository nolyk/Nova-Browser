import { create } from 'zustand';
import { useBrowserStore } from './browserStore';

export interface SleepingTabInfo {
  tabId: string;
  url: string;
  title: string;
  favicon: string;
  scrollPosition: number;
  sleepTime: number;
}

interface SleepingTabsState {
  // Settings
  enabled: boolean;
  timeout: number; // minutes, 0 = disabled
  neverSleepPinned: boolean;
  neverSleepDomains: string[];
  
  // State
  sleepingTabs: Map<string, SleepingTabInfo>;
  memorySaved: number; // bytes estimate
  tabsSleepedToday: number;
  lastResetDate: string;

  // Actions
  setEnabled: (enabled: boolean) => void;
  setTimeout: (minutes: number) => void;
  setNeverSleepPinned: (val: boolean) => void;
  addNeverSleepDomain: (domain: string) => void;
  removeNeverSleepDomain: (domain: string) => void;
  sleepTab: (tabId: string) => void;
  wakeTab: (tabId: string) => void;
  isTabSleeping: (tabId: string) => boolean;
  getSleepingInfo: (tabId: string) => SleepingTabInfo | undefined;
  neverSleepTab: (tabId: string) => void;
}

const MEMORY_PER_TAB = 150 * 1024 * 1024; // ~150MB estimate

const loadSettings = () => {
  try {
    const data = localStorage.getItem('nova-sleeping-tabs');
    return data ? JSON.parse(data) : null;
  } catch { return null; }
};

const saveSettings = (state: any) => {
  try {
    localStorage.setItem('nova-sleeping-tabs', JSON.stringify({
      enabled: state.enabled,
      timeout: state.timeout,
      neverSleepPinned: state.neverSleepPinned,
      neverSleepDomains: state.neverSleepDomains,
      memorySaved: state.memorySaved,
      tabsSleepedToday: state.tabsSleepedToday,
      lastResetDate: state.lastResetDate,
    }));
  } catch {}
};

const saved = loadSettings();
const today = new Date().toISOString().split('T')[0];

export const useSleepingTabsStore = create<SleepingTabsState>((set, get) => ({
  enabled: saved?.enabled ?? true,
  timeout: saved?.timeout ?? 15,
  neverSleepPinned: saved?.neverSleepPinned ?? true,
  neverSleepDomains: saved?.neverSleepDomains ?? [],
  sleepingTabs: new Map(),
  memorySaved: saved?.lastResetDate === today ? (saved?.memorySaved ?? 0) : 0,
  tabsSleepedToday: saved?.lastResetDate === today ? (saved?.tabsSleepedToday ?? 0) : 0,
  lastResetDate: today,

  setEnabled: (enabled) => {
    set({ enabled });
    saveSettings({ ...get(), enabled });
  },

  setTimeout: (minutes) => {
    set({ timeout: minutes });
    saveSettings({ ...get(), timeout: minutes });
  },

  setNeverSleepPinned: (val) => {
    set({ neverSleepPinned: val });
    saveSettings({ ...get(), neverSleepPinned: val });
  },

  addNeverSleepDomain: (domain) => {
    const domains = [...get().neverSleepDomains, domain];
    set({ neverSleepDomains: domains });
    saveSettings({ ...get(), neverSleepDomains: domains });
  },

  removeNeverSleepDomain: (domain) => {
    const domains = get().neverSleepDomains.filter(d => d !== domain);
    set({ neverSleepDomains: domains });
    saveSettings({ ...get(), neverSleepDomains: domains });
  },

  sleepTab: (tabId) => {
    const browserStore = useBrowserStore.getState();
    const tab = browserStore.getTabById(tabId);
    if (!tab) return;

    const state = get();

    // Don't sleep active tab
    if (tab.id === browserStore.activeTabId) return;
    // Don't sleep if already sleeping
    if (state.sleepingTabs.has(tabId)) return;
    // Don't sleep pinned tabs if setting enabled
    if (state.neverSleepPinned && tab.isPinned) return;
    // Don't sleep tabs playing audio
    if (tab.isAudible) return;
    // Don't sleep whitelisted domains
    try {
      const hostname = new URL(tab.url).hostname;
      if (state.neverSleepDomains.some(d => hostname === d || hostname.endsWith('.' + d))) return;
    } catch {}

    // Save tab info before sleeping
    const sleepInfo: SleepingTabInfo = {
      tabId,
      url: tab.url,
      title: tab.title,
      favicon: tab.favicon,
      scrollPosition: 0,
      sleepTime: Date.now(),
    };

    const newMap = new Map(state.sleepingTabs);
    newMap.set(tabId, sleepInfo);
    
    const newMemory = state.memorySaved + MEMORY_PER_TAB;
    const newCount = state.tabsSleepedToday + 1;

    set({
      sleepingTabs: newMap,
      memorySaved: newMemory,
      tabsSleepedToday: newCount,
    });
    saveSettings({ ...get(), memorySaved: newMemory, tabsSleepedToday: newCount });
  },

  wakeTab: (tabId) => {
    const state = get();
    if (!state.sleepingTabs.has(tabId)) return;

    const newMap = new Map(state.sleepingTabs);
    newMap.delete(tabId);
    set({ sleepingTabs: newMap });
  },

  isTabSleeping: (tabId) => {
    return get().sleepingTabs.has(tabId);
  },

  getSleepingInfo: (tabId) => {
    return get().sleepingTabs.get(tabId);
  },

  neverSleepTab: (tabId) => {
    const tab = useBrowserStore.getState().getTabById(tabId);
    if (!tab) return;
    try {
      const hostname = new URL(tab.url).hostname;
      get().addNeverSleepDomain(hostname);
    } catch {}
    // Wake it if sleeping
    get().wakeTab(tabId);
  },
}));

// ============================================================
// Sleep timer - checks tabs every 30 seconds
// ============================================================
let sleepInterval: ReturnType<typeof setInterval> | null = null;

export function startSleepTimer() {
  if (sleepInterval) return;
  
  sleepInterval = setInterval(() => {
    const sleepStore = useSleepingTabsStore.getState();
    if (!sleepStore.enabled || sleepStore.timeout === 0) return;

    const browserStore = useBrowserStore.getState();
    const now = Date.now();
    const timeoutMs = sleepStore.timeout * 60 * 1000;

    for (const tab of browserStore.tabs) {
      // Skip active tab
      if (tab.id === browserStore.activeTabId) continue;
      // Skip already sleeping
      if (sleepStore.sleepingTabs.has(tab.id)) continue;
      // Skip internal pages
      if (tab.url.startsWith('nova://')) continue;
      // Skip loading tabs
      if (tab.isLoading) continue;
      
      // Check inactivity
      if (now - tab.lastAccessed > timeoutMs) {
        sleepStore.sleepTab(tab.id);
      }
    }
  }, 30000);
}

export function stopSleepTimer() {
  if (sleepInterval) {
    clearInterval(sleepInterval);
    sleepInterval = null;
  }
}
