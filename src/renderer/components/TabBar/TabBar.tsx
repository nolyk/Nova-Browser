import React, { useRef, useState, useCallback } from 'react';
import { useBrowserStore } from '../../store/browserStore';
import { Tab } from '../../../shared/types';
import { TAB_MIN_WIDTH, TAB_MAX_WIDTH, TAB_PINNED_WIDTH, NEW_TAB_URL } from '../../../shared/constants';
import './TabBar.css';

export const TabBar: React.FC = () => {
  const {
    tabs, activeTabId, tabGroups, createTab, closeTab, activateTab,
    moveTab, pinTab, unpinTab, muteTab, duplicateTab,
    closeOtherTabs, closeTabsToRight,
  } = useBrowserStore();

  const [dragIndex, setDragIndex] = useState<number | null>(null);
  const [dragOverIndex, setDragOverIndex] = useState<number | null>(null);
  const [contextMenu, setContextMenu] = useState<{ x: number; y: number; tabId: string } | null>(null);
  const [hoveredTabId, setHoveredTabId] = useState<string | null>(null);
  const tabBarRef = useRef<HTMLDivElement>(null);

  const pinnedTabs = tabs.filter(t => t.isPinned);
  const unpinnedTabs = tabs.filter(t => !t.isPinned);
  const unpinnedWidth = Math.max(TAB_MIN_WIDTH, Math.min(TAB_MAX_WIDTH, (window.innerWidth - pinnedTabs.length * TAB_PINNED_WIDTH - 80) / Math.max(unpinnedTabs.length, 1)));

  const handleDragStart = useCallback((e: React.DragEvent, index: number) => {
    setDragIndex(index);
    e.dataTransfer.effectAllowed = 'move';
    e.dataTransfer.setData('text/plain', String(index));
  }, []);

  const handleDragOver = useCallback((e: React.DragEvent, index: number) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
    setDragOverIndex(index);
  }, []);

  const handleDrop = useCallback((e: React.DragEvent, toIndex: number) => {
    e.preventDefault();
    if (dragIndex !== null && dragIndex !== toIndex) {
      moveTab(dragIndex, toIndex);
    }
    setDragIndex(null);
    setDragOverIndex(null);
  }, [dragIndex, moveTab]);

  const handleDragEnd = useCallback(() => {
    setDragIndex(null);
    setDragOverIndex(null);
  }, []);

  const handleMiddleClick = useCallback((e: React.MouseEvent, tabId: string) => {
    if (e.button === 1) {
      e.preventDefault();
      closeTab(tabId);
    }
  }, [closeTab]);

  const handleContextMenu = useCallback((e: React.MouseEvent, tabId: string) => {
    e.preventDefault();
    setContextMenu({ x: e.clientX, y: e.clientY, tabId });
  }, []);

  const closeContextMenu = useCallback(() => setContextMenu(null), []);

  const renderTab = (tab: Tab, index: number) => {
    const isActive = tab.id === activeTabId;
    const isDragging = dragIndex === index;
    const isDragOver = dragOverIndex === index;
    const group = tab.groupId ? tabGroups.find(g => g.id === tab.groupId) : null;

    return (
      <div
        key={tab.id}
        className={`tab ${isActive ? 'tab-active' : ''} ${tab.isPinned ? 'tab-pinned' : ''} ${isDragging ? 'tab-dragging' : ''} ${isDragOver ? 'tab-drag-over' : ''}`}
        style={{
          width: tab.isPinned ? TAB_PINNED_WIDTH : unpinnedWidth,
          borderTopColor: group ? group.color : 'transparent',
        }}
        onClick={() => activateTab(tab.id)}
        onMouseDown={(e) => handleMiddleClick(e, tab.id)}
        onContextMenu={(e) => handleContextMenu(e, tab.id)}
        onMouseEnter={() => setHoveredTabId(tab.id)}
        onMouseLeave={() => setHoveredTabId(null)}
        draggable
        onDragStart={(e) => handleDragStart(e, index)}
        onDragOver={(e) => handleDragOver(e, index)}
        onDrop={(e) => handleDrop(e, index)}
        onDragEnd={handleDragEnd}
        title={tab.title}
        role="tab"
        aria-selected={isActive}
        aria-label={tab.title}
        tabIndex={0}
      >
        <div className="tab-content">
          {tab.isLoading ? (
            <div className="tab-spinner" />
          ) : tab.favicon ? (
            <img className="tab-favicon" src={tab.favicon} alt="" width={16} height={16} onError={(e) => { (e.target as HTMLImageElement).style.display = 'none'; }} />
          ) : (
            <svg className="tab-favicon-default" width="16" height="16" viewBox="0 0 16 16">
              <circle cx="8" cy="8" r="7" fill="none" stroke="currentColor" strokeWidth="1" opacity="0.4" />
            </svg>
          )}
          {!tab.isPinned && (
            <span className="tab-title">{tab.title || 'New Tab'}</span>
          )}
          {tab.isAudible && !tab.isMuted && (
            <button className="tab-audio-btn" onClick={(e) => { e.stopPropagation(); muteTab(tab.id); }} title="Mute tab">
              <svg width="12" height="12" viewBox="0 0 16 16"><path d="M3 5h2l3-3v12l-3-3H3a1 1 0 01-1-1V6a1 1 0 011-1zm8 1a3 3 0 010 4" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/></svg>
            </button>
          )}
          {tab.isMuted && (
            <button className="tab-audio-btn tab-muted" onClick={(e) => { e.stopPropagation(); muteTab(tab.id); }} title="Unmute tab">
              <svg width="12" height="12" viewBox="0 0 16 16"><path d="M3 5h2l3-3v12l-3-3H3a1 1 0 01-1-1V6a1 1 0 011-1zm8 3l4-4m0 4l-4-4" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/></svg>
            </button>
          )}
        </div>
        {(!tab.isPinned || isActive) && (
          <button
            className="tab-close-btn"
            onClick={(e) => { e.stopPropagation(); closeTab(tab.id); }}
            title="Close tab"
            aria-label="Close tab"
          >
            <svg width="8" height="8" viewBox="0 0 8 8">
              <path d="M1 1l6 6M7 1l-6 6" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" />
            </svg>
          </button>
        )}
        {/* Tab preview tooltip */}
        {hoveredTabId === tab.id && !isActive && tab.thumbnailDataUrl && (
          <div className="tab-preview">
            <img src={tab.thumbnailDataUrl} alt="" />
            <div className="tab-preview-title">{tab.title}</div>
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="tabbar" ref={tabBarRef} role="tablist" aria-label="Browser tabs">
      <div className="tabbar-tabs">
        {tabs.map((tab, index) => renderTab(tab, index))}
      </div>
      <button
        className="tabbar-new-tab"
        onClick={() => createTab(NEW_TAB_URL, true)}
        title="New tab (Ctrl+T)"
        aria-label="New tab"
      >
        <svg width="14" height="14" viewBox="0 0 14 14">
          <path d="M7 1v12M1 7h12" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
        </svg>
      </button>

      {/* Context Menu */}
      {contextMenu && (
        <>
          <div className="tab-context-overlay" onClick={closeContextMenu} />
          <div
            className="tab-context-menu dropdown"
            style={{ left: contextMenu.x, top: contextMenu.y, position: 'fixed' }}
          >
            <button className="dropdown-item" onClick={() => { createTab(NEW_TAB_URL, true); closeContextMenu(); }}>New tab</button>
            <button className="dropdown-item" onClick={() => { duplicateTab(contextMenu.tabId); closeContextMenu(); }}>Duplicate tab</button>
            <div className="dropdown-separator" />
            {tabs.find(t => t.id === contextMenu.tabId)?.isPinned ? (
              <button className="dropdown-item" onClick={() => { unpinTab(contextMenu.tabId); closeContextMenu(); }}>Unpin tab</button>
            ) : (
              <button className="dropdown-item" onClick={() => { pinTab(contextMenu.tabId); closeContextMenu(); }}>Pin tab</button>
            )}
            <button className="dropdown-item" onClick={() => { muteTab(contextMenu.tabId); closeContextMenu(); }}>
              {tabs.find(t => t.id === contextMenu.tabId)?.isMuted ? 'Unmute tab' : 'Mute tab'}
            </button>
            <div className="dropdown-separator" />
            <button className="dropdown-item" onClick={() => { closeOtherTabs(contextMenu.tabId); closeContextMenu(); }}>Close other tabs</button>
            <button className="dropdown-item" onClick={() => { closeTabsToRight(contextMenu.tabId); closeContextMenu(); }}>Close tabs to the right</button>
            <div className="dropdown-separator" />
            <button className="dropdown-item" onClick={() => { closeTab(contextMenu.tabId); closeContextMenu(); }}>Close tab</button>
          </div>
        </>
      )}
    </div>
  );
};
