import { create } from 'zustand';

interface FilterListConfig {
  id: string;
  name: string;
  url: string;
  enabled: boolean;
  lastUpdated: number;
  ruleCount: number;
}

interface AdBlockerStats {
  totalAdsBlocked: number;
  totalTrackersBlocked: number;
  bandwidthSaved: number;
  dailyBlocks: Record<string, number>;
  perSiteBlocks: Record<string, { ads: number; trackers: number }>;
}

interface AdBlockerState {
  enabled: boolean;
  filterLists: FilterListConfig[];
  whitelist: string[];
  customRules: string[];
  stats: AdBlockerStats;
  totalRules: number;
  isLoaded: boolean;

  loadState: () => Promise<void>;
  setEnabled: (enabled: boolean) => Promise<void>;
  toggleFilterList: (listId: string, enabled: boolean) => Promise<void>;
  addToWhitelist: (hostname: string) => Promise<void>;
  removeFromWhitelist: (hostname: string) => Promise<void>;
  setCustomRules: (rules: string[]) => Promise<void>;
  getPageStats: (hostname: string) => Promise<{ ads: number; trackers: number }>;
  isHostnameWhitelisted: (hostname: string) => Promise<boolean>;
  forceUpdateLists: () => Promise<void>;
}

export const useAdBlockerStore = create<AdBlockerState>((set, get) => ({
  enabled: true,
  filterLists: [],
  whitelist: [],
  customRules: [],
  stats: { totalAdsBlocked: 0, totalTrackersBlocked: 0, bandwidthSaved: 0, dailyBlocks: {}, perSiteBlocks: {} },
  totalRules: 0,
  isLoaded: false,

  loadState: async () => {
    try {
      if (window.electronAPI) {
        const state = await window.electronAPI.invoke('adblocker:get-state');
        if (state) {
          set({
            enabled: state.enabled,
            filterLists: state.filterLists,
            whitelist: state.whitelist,
            customRules: state.customRules,
            stats: state.stats,
            totalRules: state.totalRules,
            isLoaded: true,
          });
        }
      }
    } catch (err) {
      console.error('Failed to load ad blocker state:', err);
      set({ isLoaded: true });
    }
  },

  setEnabled: async (enabled) => {
    set({ enabled });
    try {
      if (window.electronAPI) await window.electronAPI.invoke('adblocker:set-enabled', enabled);
    } catch {}
  },

  toggleFilterList: async (listId, enabled) => {
    const lists = get().filterLists.map(l => l.id === listId ? { ...l, enabled } : l);
    set({ filterLists: lists });
    try {
      if (window.electronAPI) await window.electronAPI.invoke('adblocker:toggle-list', listId, enabled);
    } catch {}
  },

  addToWhitelist: async (hostname) => {
    const wl = [...get().whitelist, hostname];
    set({ whitelist: wl });
    try {
      if (window.electronAPI) await window.electronAPI.invoke('adblocker:add-whitelist', hostname);
    } catch {}
  },

  removeFromWhitelist: async (hostname) => {
    const wl = get().whitelist.filter(w => w !== hostname);
    set({ whitelist: wl });
    try {
      if (window.electronAPI) await window.electronAPI.invoke('adblocker:remove-whitelist', hostname);
    } catch {}
  },

  setCustomRules: async (rules) => {
    set({ customRules: rules });
    try {
      if (window.electronAPI) await window.electronAPI.invoke('adblocker:set-custom-rules', rules);
    } catch {}
  },

  getPageStats: async (hostname) => {
    try {
      if (window.electronAPI) {
        return await window.electronAPI.invoke('adblocker:get-page-stats', hostname);
      }
    } catch {}
    return { ads: 0, trackers: 0 };
  },

  isHostnameWhitelisted: async (hostname) => {
    try {
      if (window.electronAPI) {
        return await window.electronAPI.invoke('adblocker:is-whitelisted', hostname);
      }
    } catch {}
    return false;
  },

  forceUpdateLists: async () => {
    try {
      if (window.electronAPI) await window.electronAPI.invoke('adblocker:force-update');
    } catch {}
  },
}));
