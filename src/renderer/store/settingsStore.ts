import { create } from 'zustand';
import { BrowserSettings } from '../../shared/types';
import { DEFAULT_SETTINGS } from '../../shared/constants';

interface SettingsState {
  settings: BrowserSettings;
  isLoaded: boolean;
  loadSettings: () => Promise<void>;
  updateSettings: (updates: Partial<BrowserSettings>) => Promise<void>;
  resetSettings: () => Promise<void>;
  getTheme: () => string;
}

declare global {
  interface Window {
    electronAPI: any;
  }
}

export const useSettingsStore = create<SettingsState>((set, get) => ({
  settings: DEFAULT_SETTINGS as BrowserSettings,
  isLoaded: false,

  loadSettings: async () => {
    try {
      if (window.electronAPI) {
        const settings = await window.electronAPI.settingsGet();
        set({ settings, isLoaded: true });
        applyTheme(settings.theme);
      }
    } catch (err) {
      console.error('Failed to load settings:', err);
      set({ isLoaded: true });
    }
  },

  updateSettings: async (updates: Partial<BrowserSettings>) => {
    try {
      if (window.electronAPI) {
        const newSettings = await window.electronAPI.settingsUpdate(updates);
        set({ settings: newSettings });
        applyTheme(newSettings.theme);
      } else {
        set(state => {
          const mergedSettings = { ...state.settings, ...updates };
          applyTheme(mergedSettings.theme);
          return { settings: mergedSettings };
        });
      }
    } catch (err) {
      console.error('Failed to update settings:', err);
    }
  },

  resetSettings: async () => {
    try {
      if (window.electronAPI) {
        const defaultSettings = await window.electronAPI.settingsReset();
        set({ settings: defaultSettings });
        applyTheme(defaultSettings.theme);
      }
    } catch (err) {
      console.error('Failed to reset settings:', err);
    }
  },

  getTheme: () => {
    const { settings } = get();
    if (settings.theme === 'system') {
      return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
    }
    return settings.theme;
  },
}));

function applyTheme(theme: string | undefined): void {
  const root = document.documentElement;
  const validThemes = ['light', 'dark', 'incognito', 'system'];
  const normalizedTheme = validThemes.includes(theme || '') ? theme : 'light';

  if (normalizedTheme === 'system') {
    const isDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
    root.setAttribute('data-theme', isDark ? 'dark' : 'light');
  } else {
    root.setAttribute('data-theme', normalizedTheme || 'light');
  }
}

// Listen for system theme changes
if (typeof window !== 'undefined') {
  window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => {
    const state = useSettingsStore.getState();
    if (state.settings.theme === 'system') {
      applyTheme('system');
    }
  });
}
