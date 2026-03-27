import { create } from 'zustand';

export type SidebarAppId = 'bookmarks' | 'history' | 'downloads' | 'notes' | 'calculator' | 'translator' | 'readlater' | 'ai' | string;

export interface WebPanel {
  id: string;
  title: string;
  url: string;
  favicon: string;
  order: number;
}

export interface Note {
  id: string;
  title: string;
  content: string;
  createdAt: number;
  updatedAt: number;
}

export interface ReadLaterItem {
  id: string;
  url: string;
  title: string;
  favicon: string;
  addedAt: number;
}

interface SidebarState {
  isOpen: boolean;
  isExpanded: boolean;
  width: number;
  activeApp: SidebarAppId | null;
  enabledApps: SidebarAppId[];
  webPanels: WebPanel[];
  notes: Note[];
  readLaterItems: ReadLaterItem[];

  // Actions
  toggle: () => void;
  open: (appId?: SidebarAppId) => void;
  close: () => void;
  setExpanded: (expanded: boolean) => void;
  setWidth: (width: number) => void;
  setActiveApp: (appId: SidebarAppId | null) => void;
  toggleApp: (appId: SidebarAppId) => void;
  setEnabledApps: (apps: SidebarAppId[]) => void;

  // Web Panels
  addWebPanel: (panel: Omit<WebPanel, 'id' | 'order'>) => void;
  removeWebPanel: (id: string) => void;
  updateWebPanel: (id: string, updates: Partial<WebPanel>) => void;
  reorderWebPanels: (panelIds: string[]) => void;

  // Notes
  addNote: () => string;
  updateNote: (id: string, updates: Partial<Note>) => void;
  deleteNote: (id: string) => void;

  // Read Later
  addReadLater: (item: Omit<ReadLaterItem, 'id' | 'addedAt'>) => void;
  removeReadLater: (id: string) => void;
}

const generateId = () => Math.random().toString(36).substr(2, 9);

const loadFromStorage = <T>(key: string, fallback: T): T => {
  try {
    const data = localStorage.getItem(`nova-sidebar-${key}`);
    return data ? JSON.parse(data) : fallback;
  } catch { return fallback; }
};

const saveToStorage = (key: string, value: any) => {
  try { localStorage.setItem(`nova-sidebar-${key}`, JSON.stringify(value)); } catch {}
};

const DEFAULT_APPS: SidebarAppId[] = ['bookmarks', 'history', 'downloads', 'notes', 'calculator', 'translator', 'readlater'];

export const useSidebarStore = create<SidebarState>((set, get) => ({
  isOpen: false,
  isExpanded: true,
  width: 320,
  activeApp: null,
  enabledApps: loadFromStorage('enabledApps', DEFAULT_APPS),
  webPanels: loadFromStorage('webPanels', []),
  notes: loadFromStorage('notes', []),
  readLaterItems: loadFromStorage('readLaterItems', []),

  toggle: () => {
    const { isOpen } = get();
    if (isOpen) {
      set({ isOpen: false, activeApp: null });
    } else {
      set({ isOpen: true, isExpanded: true, activeApp: get().activeApp || 'bookmarks' });
    }
  },

  open: (appId) => {
    set({ isOpen: true, isExpanded: true, activeApp: appId || get().activeApp || 'bookmarks' });
  },

  close: () => set({ isOpen: false, activeApp: null }),

  setExpanded: (expanded) => set({ isExpanded: expanded }),

  setWidth: (width) => set({ width: Math.max(200, Math.min(500, width)) }),

  setActiveApp: (appId) => {
    if (appId) {
      set({ activeApp: appId, isOpen: true, isExpanded: true });
    } else {
      set({ activeApp: null });
    }
  },

  toggleApp: (appId) => {
    const { activeApp, isOpen } = get();
    if (isOpen && activeApp === appId) {
      set({ isOpen: false, activeApp: null });
    } else {
      set({ isOpen: true, isExpanded: true, activeApp: appId });
    }
  },

  setEnabledApps: (apps) => {
    set({ enabledApps: apps });
    saveToStorage('enabledApps', apps);
  },

  addWebPanel: (panel) => {
    const { webPanels } = get();
    const newPanel: WebPanel = {
      ...panel,
      id: generateId(),
      order: webPanels.length,
    };
    const updated = [...webPanels, newPanel];
    set({ webPanels: updated });
    saveToStorage('webPanels', updated);
  },

  removeWebPanel: (id) => {
    const updated = get().webPanels.filter(p => p.id !== id);
    set({ webPanels: updated });
    saveToStorage('webPanels', updated);
  },

  updateWebPanel: (id, updates) => {
    const updated = get().webPanels.map(p => p.id === id ? { ...p, ...updates } : p);
    set({ webPanels: updated });
    saveToStorage('webPanels', updated);
  },

  reorderWebPanels: (panelIds) => {
    const { webPanels } = get();
    const reordered = panelIds.map((id, i) => {
      const panel = webPanels.find(p => p.id === id);
      return panel ? { ...panel, order: i } : null;
    }).filter(Boolean) as WebPanel[];
    set({ webPanels: reordered });
    saveToStorage('webPanels', reordered);
  },

  addNote: () => {
    const id = generateId();
    const note: Note = { id, title: 'Untitled', content: '', createdAt: Date.now(), updatedAt: Date.now() };
    const updated = [...get().notes, note];
    set({ notes: updated });
    saveToStorage('notes', updated);
    return id;
  },

  updateNote: (id, updates) => {
    const updated = get().notes.map(n => n.id === id ? { ...n, ...updates, updatedAt: Date.now() } : n);
    set({ notes: updated });
    saveToStorage('notes', updated);
  },

  deleteNote: (id) => {
    const updated = get().notes.filter(n => n.id !== id);
    set({ notes: updated });
    saveToStorage('notes', updated);
  },

  addReadLater: (item) => {
    const exists = get().readLaterItems.some(r => r.url === item.url);
    if (exists) return;
    const newItem: ReadLaterItem = { ...item, id: generateId(), addedAt: Date.now() };
    const updated = [...get().readLaterItems, newItem];
    set({ readLaterItems: updated });
    saveToStorage('readLaterItems', updated);
  },

  removeReadLater: (id) => {
    const updated = get().readLaterItems.filter(r => r.id !== id);
    set({ readLaterItems: updated });
    saveToStorage('readLaterItems', updated);
  },
}));
