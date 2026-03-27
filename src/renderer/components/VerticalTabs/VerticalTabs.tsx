import React, { useState, useRef, useEffect, useCallback } from 'react';
import { useBrowserStore } from '../../store/browserStore';
import { useSleepingTabsStore } from '../../store/sleepingTabsStore';
import { NEW_TAB_URL } from '../../../shared/constants';
import './VerticalTabs.css';

interface VerticalTabsProps {
  width: number;
  collapsed: boolean;
  onWidthChange: (w: number) => void;
  onToggleCollapse: () => void;
}

export const VerticalTabs: React.FC<VerticalTabsProps> = ({ width, collapsed, onWidthChange, onToggleCollapse }) => {
  const store = useBrowserStore();
  const sleepStore = useSleepingTabsStore();
  const [search, setSearch] = useState('');
  const [isResizing, setIsResizing] = useState(false);
  const resizeRef = useRef<{ startX: number; startW: number } | null>(null);
  const [collapsedGroups, setCollapsedGroups] = useState<Set<string>>(new Set());

  // Filter tabs by search
  const filteredTabs = search
    ? store.tabs.filter(t => t.title.toLowerCase().includes(search.toLowerCase()) || t.url.toLowerCase().includes(search.toLowerCase()))
    : store.tabs;

  // Group tabs by group id
  const groups = store.tabGroups || [];

  // Resize handling
  const handleResizeStart = useCallback((e: React.MouseEvent) => {
    e.preventDefault();
    resizeRef.current = { startX: e.clientX, startW: width };
    setIsResizing(true);
  }, [width]);

  useEffect(() => {
    if (!isResizing) return;
    const handleMove = (e: MouseEvent) => {
      if (!resizeRef.current) return;
      const delta = e.clientX - resizeRef.current.startX;
      onWidthChange(Math.max(48, Math.min(400, resizeRef.current.startW + delta)));
    };
    const handleUp = () => setIsResizing(false);
    window.addEventListener('mousemove', handleMove);
    window.addEventListener('mouseup', handleUp);
    return () => { window.removeEventListener('mousemove', handleMove); window.removeEventListener('mouseup', handleUp); };
  }, [isResizing, onWidthChange]);

  const toggleGroup = (groupId: string) => {
    const next = new Set(collapsedGroups);
    if (next.has(groupId)) next.delete(groupId); else next.add(groupId);
    setCollapsedGroups(next);
  };

  const handleTabClick = (tabId: string) => {
    // Wake sleeping tab
    if (sleepStore.isTabSleeping(tabId)) {
      sleepStore.wakeTab(tabId);
    }
    store.activateTab(tabId);
  };

  const handleTabClose = (e: React.MouseEvent, tabId: string) => {
    e.stopPropagation();
    store.closeTab(tabId);
  };

  const handleContextMenu = (e: React.MouseEvent, tabId: string) => {
    e.preventDefault();
    // Basic context menu actions could be dispatched here
  };

  // Organize tabs: pinned first, then grouped, then ungrouped
  const pinnedTabs = filteredTabs.filter(t => t.isPinned);
  const unpinnedTabs = filteredTabs.filter(t => !t.isPinned);

  const groupedTabIds = new Set<string>();
  groups.forEach(g => g.tabIds.forEach(id => groupedTabIds.add(id)));

  const ungroupedTabs = unpinnedTabs.filter(t => !groupedTabIds.has(t.id));

  return (
    <div
      className={`vertical-tabs-panel ${collapsed ? 'vertical-tabs-panel--collapsed' : ''}`}
      style={{ width: collapsed ? 48 : width }}
    >
      {/* Resize handle */}
      {!collapsed && (
        <div className="vtab-resize-handle" onMouseDown={handleResizeStart} />
      )}

      {/* Header */}
      <div className="vertical-tabs-header">
        <button className="vertical-tabs-toggle-btn" onClick={onToggleCollapse} title={collapsed ? 'Expand tabs' : 'Collapse tabs'}>
          <svg width="16" height="16" viewBox="0 0 16 16">
            {collapsed ? (
              <path d="M6 3l5 5-5 5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" fill="none"/>
            ) : (
              <path d="M3 4h10M3 8h10M3 12h10" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
            )}
          </svg>
        </button>
        {!collapsed && (
          <input
            className="vertical-tabs-search"
            placeholder="Search tabs..."
            value={search}
            onChange={e => setSearch(e.target.value)}
          />
        )}
      </div>

      {/* New tab button */}
      <button className="vertical-tabs-new-btn" onClick={() => store.createTab(NEW_TAB_URL, true)}>
        <svg width="14" height="14" viewBox="0 0 16 16"><path d="M8 3v10M3 8h10" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/></svg>
        <span>New tab</span>
      </button>

      {/* Tab count */}
      {!collapsed && (
        <div className="vertical-tabs-count">
          {store.tabs.length} tab{store.tabs.length !== 1 ? 's' : ''}
          {sleepStore.sleepingTabs.size > 0 && ` · ${sleepStore.sleepingTabs.size} sleeping`}
        </div>
      )}

      {/* Tab list */}
      <div className="vertical-tabs-list">
        {/* Pinned tabs */}
        {pinnedTabs.map(tab => (
          <TabItem
            key={tab.id}
            tab={tab}
            isActive={tab.id === store.activeTabId}
            isSleeping={sleepStore.isTabSleeping(tab.id)}
            collapsed={collapsed}
            onClick={() => handleTabClick(tab.id)}
            onClose={(e) => handleTabClose(e, tab.id)}
            onContextMenu={(e) => handleContextMenu(e, tab.id)}
            isPinnedSection
          />
        ))}

        {/* Tab groups */}
        {groups.map(group => {
          const groupTabs = unpinnedTabs.filter(t => group.tabIds.includes(t.id));
          if (groupTabs.length === 0) return null;
          const isCollapsed = collapsedGroups.has(group.id);

          return (
            <div key={group.id}>
              {!collapsed && (
                <button className="vtab-group-header" onClick={() => toggleGroup(group.id)}>
                  <svg className={`vtab-group-chevron ${isCollapsed ? 'vtab-group-chevron--collapsed' : ''}`} viewBox="0 0 12 12">
                    <path d="M3 4l3 4 3-4" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" fill="none"/>
                  </svg>
                  <span className="vtab-group-dot" style={{ background: group.color }} />
                  <span>{group.name}</span>
                  <span style={{ marginLeft: 'auto', opacity: 0.5 }}>{groupTabs.length}</span>
                </button>
              )}
              {!isCollapsed && groupTabs.map(tab => (
                <TabItem
                  key={tab.id}
                  tab={tab}
                  isActive={tab.id === store.activeTabId}
                  isSleeping={sleepStore.isTabSleeping(tab.id)}
                  collapsed={collapsed}
                  onClick={() => handleTabClick(tab.id)}
                  onClose={(e) => handleTabClose(e, tab.id)}
                  onContextMenu={(e) => handleContextMenu(e, tab.id)}
                />
              ))}
            </div>
          );
        })}

        {/* Ungrouped tabs */}
        {ungroupedTabs.map(tab => (
          <TabItem
            key={tab.id}
            tab={tab}
            isActive={tab.id === store.activeTabId}
            isSleeping={sleepStore.isTabSleeping(tab.id)}
            collapsed={collapsed}
            onClick={() => handleTabClick(tab.id)}
            onClose={(e) => handleTabClose(e, tab.id)}
            onContextMenu={(e) => handleContextMenu(e, tab.id)}
          />
        ))}
      </div>
    </div>
  );
};

// ============================================================
// Tab Item
// ============================================================
interface TabItemProps {
  tab: any;
  isActive: boolean;
  isSleeping: boolean;
  collapsed: boolean;
  isPinnedSection?: boolean;
  onClick: () => void;
  onClose: (e: React.MouseEvent) => void;
  onContextMenu: (e: React.MouseEvent) => void;
}

const TabItem: React.FC<TabItemProps> = ({ tab, isActive, isSleeping, collapsed, isPinnedSection, onClick, onClose, onContextMenu }) => {
  const classes = [
    'vtab-item',
    isActive && 'vtab-item--active',
    isSleeping && 'vtab-item--sleeping',
    isPinnedSection && 'vtab-item--pinned',
  ].filter(Boolean).join(' ');

  return (
    <button
      className={classes}
      onClick={onClick}
      onContextMenu={onContextMenu}
      title={collapsed ? `${tab.title}\n${tab.url}` : undefined}
    >
      {/* Favicon / Loading */}
      {tab.isLoading ? (
        <div className="vtab-loading" />
      ) : (
        <div style={{ position: 'relative', flexShrink: 0 }}>
          <img
            className="vtab-favicon"
            src={tab.favicon || `https://www.google.com/s2/favicons?domain=${(() => { try { return new URL(tab.url).hostname; } catch { return ''; } })()}&sz=16`}
            alt=""
            onError={e => {
              e.currentTarget.src = 'data:image/svg+xml,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16"><circle cx="8" cy="8" r="7" fill="%23666"/></svg>';
            }}
          />
          {isSleeping && <span className="vtab-sleeping-indicator">💤</span>}
        </div>
      )}

      {/* Tab info (hidden in collapsed mode by CSS) */}
      {!collapsed && (
        <>
          <div className="vtab-info">
            <div className="vtab-title">{tab.title || 'New Tab'}</div>
            {!isPinnedSection && <div className="vtab-url">{(() => { try { return new URL(tab.url).hostname; } catch { return tab.url; } })()}</div>}
          </div>

          {/* Audio indicator */}
          {tab.isAudible && (
            <span className="vtab-audio-icon">
              <svg width="12" height="12" viewBox="0 0 16 16"><path d="M3 5h2l4-3v12l-4-3H3V5z" fill="currentColor"/><path d="M11 5.5a3 3 0 0 1 0 5M12.5 3a6 6 0 0 1 0 10" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" fill="none"/></svg>
            </span>
          )}

          {/* Close button */}
          <button className="vtab-close" onClick={onClose}>
            <svg width="10" height="10" viewBox="0 0 10 10"><path d="M2 2l6 6M8 2l-6 6" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round"/></svg>
          </button>
        </>
      )}
    </button>
  );
};
