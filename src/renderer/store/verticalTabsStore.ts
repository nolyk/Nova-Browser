import { create } from 'zustand';

interface VerticalTabsState {
  enabled: boolean;
  width: number;
  collapsed: boolean;
  autoGroupByDomain: boolean;
  treeStyleEnabled: boolean;

  setEnabled: (enabled: boolean) => void;
  setWidth: (width: number) => void;
  setCollapsed: (collapsed: boolean) => void;
  toggle: () => void;
  setAutoGroupByDomain: (val: boolean) => void;
  setTreeStyleEnabled: (val: boolean) => void;
}

const loadSettings = () => {
  try {
    const data = localStorage.getItem('nova-vertical-tabs');
    return data ? JSON.parse(data) : null;
  } catch { return null; }
};

const saveSettings = (state: any) => {
  try {
    localStorage.setItem('nova-vertical-tabs', JSON.stringify({
      enabled: state.enabled,
      width: state.width,
      collapsed: state.collapsed,
      autoGroupByDomain: state.autoGroupByDomain,
      treeStyleEnabled: state.treeStyleEnabled,
    }));
  } catch {}
};

const saved = loadSettings();

export const useVerticalTabsStore = create<VerticalTabsState>((set, get) => ({
  enabled: saved?.enabled ?? false,
  width: saved?.width ?? 250,
  collapsed: saved?.collapsed ?? false,
  autoGroupByDomain: saved?.autoGroupByDomain ?? false,
  treeStyleEnabled: saved?.treeStyleEnabled ?? false,

  setEnabled: (enabled) => { set({ enabled }); saveSettings({ ...get(), enabled }); },
  setWidth: (width) => { set({ width }); saveSettings({ ...get(), width }); },
  setCollapsed: (collapsed) => { set({ collapsed }); saveSettings({ ...get(), collapsed }); },
  toggle: () => { const e = !get().enabled; set({ enabled: e }); saveSettings({ ...get(), enabled: e }); },
  setAutoGroupByDomain: (val) => { set({ autoGroupByDomain: val }); saveSettings({ ...get(), autoGroupByDomain: val }); },
  setTreeStyleEnabled: (val) => { set({ treeStyleEnabled: val }); saveSettings({ ...get(), treeStyleEnabled: val }); },
}));
