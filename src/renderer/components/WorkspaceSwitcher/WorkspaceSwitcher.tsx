import React, { useState, useRef, useEffect } from 'react';
import { useWorkspacesStore } from '../../store/workspacesStore';
import './WorkspaceSwitcher.css';

const WORKSPACE_COLORS = ['#4285f4', '#34a853', '#9c27b0', '#ea4335', '#ff9800', '#00bcd4', '#795548', '#607d8b'];
const WORKSPACE_ICONS = ['🏠', '💼', '📚', '🎮', '🎵', '🛒', '✈️', '💡', '🔬', '🎨'];

export const WorkspaceSwitcher: React.FC = () => {
  const store = useWorkspacesStore();
  const [showDropdown, setShowDropdown] = useState(false);
  const [showManager, setShowManager] = useState(false);
  const [newName, setNewName] = useState('');
  const dropdownRef = useRef<HTMLDivElement>(null);

  const activeWs = store.getActiveWorkspace();

  useEffect(() => {
    if (!showDropdown) return;
    const handler = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setShowDropdown(false);
        setShowManager(false);
      }
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, [showDropdown]);

  // Keyboard shortcuts: Ctrl+Shift+1/2/3...
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.ctrlKey && e.shiftKey && e.key >= '1' && e.key <= '9') {
        const idx = parseInt(e.key) - 1;
        if (idx < store.workspaces.length) {
          e.preventDefault();
          store.switchWorkspace(store.workspaces[idx].id);
        }
      }
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [store.workspaces]);

  const handleCreate = () => {
    if (!newName.trim()) return;
    const color = WORKSPACE_COLORS[store.workspaces.length % WORKSPACE_COLORS.length];
    const icon = WORKSPACE_ICONS[store.workspaces.length % WORKSPACE_ICONS.length];
    store.createWorkspace(newName.trim(), color, icon);
    setNewName('');
  };

  return (
    <div className="workspace-switcher" ref={dropdownRef}>
      <button className="workspace-switcher-btn" onClick={() => setShowDropdown(!showDropdown)}>
        <span className="workspace-dot" style={{ background: activeWs.color }} />
        <span>{activeWs.name}</span>
        <svg width="10" height="10" viewBox="0 0 10 10"><path d="M2 4l3 3 3-3" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" fill="none"/></svg>
      </button>

      {showDropdown && (
        <div className="workspace-switcher-dropdown">
          {!showManager ? (
            <>
              {store.workspaces.map((ws, i) => (
                <button
                  key={ws.id}
                  className={`workspace-item ${ws.id === store.activeWorkspaceId ? 'workspace-item--active' : ''}`}
                  onClick={() => { store.switchWorkspace(ws.id); setShowDropdown(false); }}
                >
                  <span className="workspace-item-icon">{ws.icon}</span>
                  <div className="workspace-item-info">
                    <div className="workspace-item-name">{ws.name}</div>
                    <div className="workspace-item-count">{ws.tabIds.length} tabs · Ctrl+Shift+{i + 1}</div>
                  </div>
                  <span className="workspace-dot" style={{ background: ws.color }} />
                </button>
              ))}
              <div className="workspace-dropdown-sep" />
              <button className="workspace-dropdown-action" onClick={() => setShowManager(true)}>
                <svg width="14" height="14" viewBox="0 0 16 16"><circle cx="8" cy="8" r="3" fill="none" stroke="currentColor" strokeWidth="1.3"/><path d="M8 1v3M8 12v3M1 8h3M12 8h3" stroke="currentColor" strokeWidth="1.1" strokeLinecap="round"/></svg>
                Manage workspaces
              </button>
              <button className="workspace-dropdown-action" onClick={() => {
                const color = WORKSPACE_COLORS[store.workspaces.length % WORKSPACE_COLORS.length];
                const icon = WORKSPACE_ICONS[store.workspaces.length % WORKSPACE_ICONS.length];
                store.createWorkspace('New workspace', color, icon);
              }}>
                <svg width="14" height="14" viewBox="0 0 16 16"><path d="M8 3v10M3 8h10" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/></svg>
                New workspace
              </button>
            </>
          ) : (
            <div className="workspace-manager">
              {store.workspaces.map(ws => (
                <div key={ws.id} className="workspace-manager-item">
                  <span style={{ fontSize: 18, cursor: 'pointer' }} onClick={() => {
                    const idx = WORKSPACE_ICONS.indexOf(ws.icon);
                    const nextIcon = WORKSPACE_ICONS[(idx + 1) % WORKSPACE_ICONS.length];
                    store.updateWorkspace(ws.id, { icon: nextIcon });
                  }}>{ws.icon}</span>
                  <input
                    value={ws.name}
                    onChange={e => store.updateWorkspace(ws.id, { name: e.target.value })}
                  />
                  <input
                    type="color"
                    value={ws.color}
                    onChange={e => store.updateWorkspace(ws.id, { color: e.target.value })}
                    style={{ width: 28, height: 28, padding: 0, border: 'none', cursor: 'pointer' }}
                  />
                  <label style={{ fontSize: 11, color: 'var(--text-tertiary)', whiteSpace: 'nowrap' }}>
                    <input
                      type="checkbox"
                      checked={ws.separateCookies}
                      onChange={e => store.updateWorkspace(ws.id, { separateCookies: e.target.checked })}
                      style={{ marginRight: 4 }}
                    />
                    Isolated
                  </label>
                  {ws.id !== 'personal' && (
                    <button className="workspace-manager-delete" onClick={() => store.deleteWorkspace(ws.id)} title="Delete">
                      <svg width="12" height="12" viewBox="0 0 12 12"><path d="M3 3l6 6M9 3l-6 6" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round"/></svg>
                    </button>
                  )}
                </div>
              ))}
              <div className="workspace-new-form">
                <input placeholder="New workspace name" value={newName} onChange={e => setNewName(e.target.value)} onKeyDown={e => e.key === 'Enter' && handleCreate()} />
                <button onClick={handleCreate}>Add</button>
              </div>
              <button className="workspace-dropdown-action" onClick={() => setShowManager(false)} style={{ marginTop: 4 }}>
                ← Back
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export const WorkspaceIndicator: React.FC = () => {
  const activeWs = useWorkspacesStore(s => {
    const ws = s.workspaces.find(w => w.id === s.activeWorkspaceId);
    return ws || s.workspaces[0];
  });

  return <div className="workspace-indicator" style={{ backgroundColor: activeWs.color }} />;
};
