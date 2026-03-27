import { create } from 'zustand';

export interface Workspace {
  id: string;
  name: string;
  color: string;
  icon: string;
  tabIds: string[];
  activeTabId: string | null;
  separateCookies: boolean;
  separateBookmarks: boolean;
  order: number;
}

interface WorkspacesState {
  workspaces: Workspace[];
  activeWorkspaceId: string;

  // Actions
  createWorkspace: (name: string, color: string, icon: string) => string;
  deleteWorkspace: (id: string) => void;
  updateWorkspace: (id: string, updates: Partial<Workspace>) => void;
  switchWorkspace: (id: string) => void;
  reorderWorkspaces: (ids: string[]) => void;
  addTabToWorkspace: (workspaceId: string, tabId: string) => void;
  removeTabFromWorkspace: (workspaceId: string, tabId: string) => void;
  getActiveWorkspace: () => Workspace;
  getPartition: (workspaceId: string) => string;
}

const genId = () => Math.random().toString(36).substr(2, 8);

const DEFAULT_WORKSPACES: Workspace[] = [
  { id: 'personal', name: 'Personal', color: '#4285f4', icon: '🏠', tabIds: [], activeTabId: null, separateCookies: false, separateBookmarks: false, order: 0 },
  { id: 'work', name: 'Work', color: '#34a853', icon: '💼', tabIds: [], activeTabId: null, separateCookies: false, separateBookmarks: false, order: 1 },
  { id: 'study', name: 'Study', color: '#9c27b0', icon: '📚', tabIds: [], activeTabId: null, separateCookies: false, separateBookmarks: false, order: 2 },
];

const loadState = () => {
  try {
    const data = localStorage.getItem('nova-workspaces');
    if (data) {
      const parsed = JSON.parse(data);
      return {
        workspaces: parsed.workspaces || DEFAULT_WORKSPACES,
        activeWorkspaceId: parsed.activeWorkspaceId || 'personal',
      };
    }
  } catch {}
  return { workspaces: DEFAULT_WORKSPACES, activeWorkspaceId: 'personal' };
};

const saveState = (state: { workspaces: Workspace[]; activeWorkspaceId: string }) => {
  try {
    localStorage.setItem('nova-workspaces', JSON.stringify(state));
  } catch {}
};

const initial = loadState();

export const useWorkspacesStore = create<WorkspacesState>((set, get) => ({
  workspaces: initial.workspaces,
  activeWorkspaceId: initial.activeWorkspaceId,

  createWorkspace: (name, color, icon) => {
    const id = genId();
    const ws: Workspace = {
      id, name, color, icon, tabIds: [], activeTabId: null,
      separateCookies: false, separateBookmarks: false,
      order: get().workspaces.length,
    };
    const workspaces = [...get().workspaces, ws];
    set({ workspaces });
    saveState({ workspaces, activeWorkspaceId: get().activeWorkspaceId });
    return id;
  },

  deleteWorkspace: (id) => {
    if (id === 'personal') return; // Can't delete default
    const state = get();
    const workspaces = state.workspaces.filter(w => w.id !== id);
    const activeWorkspaceId = state.activeWorkspaceId === id ? 'personal' : state.activeWorkspaceId;
    set({ workspaces, activeWorkspaceId });
    saveState({ workspaces, activeWorkspaceId });
  },

  updateWorkspace: (id, updates) => {
    const workspaces = get().workspaces.map(w => w.id === id ? { ...w, ...updates } : w);
    set({ workspaces });
    saveState({ workspaces, activeWorkspaceId: get().activeWorkspaceId });
  },

  switchWorkspace: (id) => {
    const state = get();
    if (id === state.activeWorkspaceId) return;
    set({ activeWorkspaceId: id });
    saveState({ workspaces: state.workspaces, activeWorkspaceId: id });
  },

  reorderWorkspaces: (ids) => {
    const { workspaces } = get();
    const reordered = ids.map((id, i) => {
      const ws = workspaces.find(w => w.id === id);
      return ws ? { ...ws, order: i } : null;
    }).filter(Boolean) as Workspace[];
    set({ workspaces: reordered });
    saveState({ workspaces: reordered, activeWorkspaceId: get().activeWorkspaceId });
  },

  addTabToWorkspace: (workspaceId, tabId) => {
    const workspaces = get().workspaces.map(w => {
      if (w.id === workspaceId && !w.tabIds.includes(tabId)) {
        return { ...w, tabIds: [...w.tabIds, tabId] };
      }
      return w;
    });
    set({ workspaces });
    saveState({ workspaces, activeWorkspaceId: get().activeWorkspaceId });
  },

  removeTabFromWorkspace: (workspaceId, tabId) => {
    const workspaces = get().workspaces.map(w => {
      if (w.id === workspaceId) {
        return { ...w, tabIds: w.tabIds.filter(id => id !== tabId) };
      }
      return w;
    });
    set({ workspaces });
    saveState({ workspaces, activeWorkspaceId: get().activeWorkspaceId });
  },

  getActiveWorkspace: () => {
    const state = get();
    return state.workspaces.find(w => w.id === state.activeWorkspaceId) || state.workspaces[0];
  },

  getPartition: (workspaceId) => {
    const ws = get().workspaces.find(w => w.id === workspaceId);
    if (ws?.separateCookies) return `persist:workspace-${workspaceId}`;
    return 'persist:default';
  },
}));
