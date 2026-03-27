import { create } from 'zustand';

export type SplitLayout = 'horizontal' | 'vertical' | 'grid';

export interface SplitPanel {
  id: string;
  tabId: string;
  url: string;
}

interface SplitViewState {
  enabled: boolean;
  layout: SplitLayout;
  panels: SplitPanel[];
  activePanel: string | null;
  ratio: number; // 0-1, position of divider
  syncScroll: boolean;

  // Actions
  activate: (layout: SplitLayout, tabId: string, secondTabId: string) => void;
  deactivate: () => void;
  setLayout: (layout: SplitLayout) => void;
  setActivePanel: (panelId: string) => void;
  setRatio: (ratio: number) => void;
  setSyncScroll: (sync: boolean) => void;
  swapPanels: () => void;
  closePanel: (panelId: string) => void;
  updatePanelTab: (panelId: string, tabId: string, url: string) => void;
}

const genId = () => Math.random().toString(36).substr(2, 6);

export const useSplitViewStore = create<SplitViewState>((set, get) => ({
  enabled: false,
  layout: 'horizontal',
  panels: [],
  activePanel: null,
  ratio: 0.5,
  syncScroll: false,

  activate: (layout, tabId, secondTabId) => {
    const panels: SplitPanel[] = [
      { id: genId(), tabId, url: '' },
      { id: genId(), tabId: secondTabId, url: '' },
    ];
    set({ enabled: true, layout, panels, activePanel: panels[0].id, ratio: 0.5 });
  },

  deactivate: () => set({ enabled: false, panels: [], activePanel: null }),

  setLayout: (layout) => set({ layout }),

  setActivePanel: (panelId) => set({ activePanel: panelId }),

  setRatio: (ratio) => set({ ratio: Math.max(0.2, Math.min(0.8, ratio)) }),

  setSyncScroll: (sync) => set({ syncScroll: sync }),

  swapPanels: () => {
    const { panels } = get();
    if (panels.length >= 2) {
      set({ panels: [panels[1], panels[0], ...panels.slice(2)] });
    }
  },

  closePanel: (panelId) => {
    const { panels } = get();
    const remaining = panels.filter(p => p.id !== panelId);
    if (remaining.length <= 1) {
      set({ enabled: false, panels: [], activePanel: null });
    } else {
      set({ panels: remaining, activePanel: remaining[0].id });
    }
  },

  updatePanelTab: (panelId, tabId, url) => {
    const panels = get().panels.map(p => p.id === panelId ? { ...p, tabId, url } : p);
    set({ panels });
  },
}));
