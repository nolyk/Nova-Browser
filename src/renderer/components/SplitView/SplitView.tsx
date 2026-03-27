import React, { useState, useRef, useEffect, useCallback } from 'react';
import { useSplitViewStore, SplitLayout } from '../../store/splitViewStore';
import { useBrowserStore } from '../../store/browserStore';
import './SplitView.css';

export const SplitView: React.FC = () => {
  const split = useSplitViewStore();
  const store = useBrowserStore();
  const [isResizing, setIsResizing] = useState(false);
  const resizeRef = useRef<{ start: number; startRatio: number } | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  const isVertical = split.layout === 'horizontal'; // horizontal split = side-by-side = flex-row

  // Resize divider handling
  const handleDividerDown = useCallback((e: React.MouseEvent) => {
    e.preventDefault();
    resizeRef.current = {
      start: isVertical ? e.clientX : e.clientY,
      startRatio: split.ratio,
    };
    setIsResizing(true);
  }, [isVertical, split.ratio]);

  useEffect(() => {
    if (!isResizing) return;
    const handleMove = (e: MouseEvent) => {
      if (!resizeRef.current || !containerRef.current) return;
      const rect = containerRef.current.getBoundingClientRect();
      const total = isVertical ? rect.width : rect.height;
      const current = isVertical ? e.clientX - rect.left : e.clientY - rect.top;
      split.setRatio(current / total);
    };
    const handleUp = () => setIsResizing(false);
    window.addEventListener('mousemove', handleMove);
    window.addEventListener('mouseup', handleUp);
    return () => {
      window.removeEventListener('mousemove', handleMove);
      window.removeEventListener('mouseup', handleUp);
    };
  }, [isResizing, isVertical]);

  if (!split.enabled || split.panels.length < 2) return null;

  const panel1 = split.panels[0];
  const panel2 = split.panels[1];
  const tab1 = store.tabs.find(t => t.id === panel1.tabId);
  const tab2 = store.tabs.find(t => t.id === panel2.tabId);

  const ratio = split.ratio;
  const size1 = `${ratio * 100}%`;
  const size2 = `${(1 - ratio) * 100}%`;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', flex: 1, minHeight: 0 }}>
      {/* Split controls bar */}
      <div className="split-controls">
        <button
          className={`split-control-btn ${split.layout === 'horizontal' ? 'split-control-btn--active' : ''}`}
          onClick={() => split.setLayout('horizontal')}
          title="Side by side"
        >
          <svg viewBox="0 0 16 16"><rect x="1" y="2" width="6" height="12" rx="1" fill="none" stroke="currentColor" strokeWidth="1.3"/><rect x="9" y="2" width="6" height="12" rx="1" fill="none" stroke="currentColor" strokeWidth="1.3"/></svg>
        </button>
        <button
          className={`split-control-btn ${split.layout === 'vertical' ? 'split-control-btn--active' : ''}`}
          onClick={() => split.setLayout('vertical')}
          title="Top and bottom"
        >
          <svg viewBox="0 0 16 16"><rect x="2" y="1" width="12" height="6" rx="1" fill="none" stroke="currentColor" strokeWidth="1.3"/><rect x="2" y="9" width="12" height="6" rx="1" fill="none" stroke="currentColor" strokeWidth="1.3"/></svg>
        </button>
        <div className="split-controls-sep" />
        <button className="split-control-btn" onClick={() => split.swapPanels()} title="Swap panels">
          <svg viewBox="0 0 16 16"><path d="M4 5l-3 3 3 3M12 5l3 3-3 3M1 8h14" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" fill="none"/></svg>
        </button>
        <button
          className={`split-control-btn ${split.syncScroll ? 'split-control-btn--active' : ''}`}
          onClick={() => split.setSyncScroll(!split.syncScroll)}
          title="Sync scroll"
        >
          <svg viewBox="0 0 16 16"><path d="M4 2v12M12 2v12M4 8h8" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" fill="none"/><path d="M2 4l2-2 2 2M10 4l2-2 2 2M2 12l2 2 2-2M10 12l2 2 2-2" stroke="currentColor" strokeWidth="1" strokeLinecap="round" strokeLinejoin="round" fill="none"/></svg>
        </button>
        <div style={{ flex: 1 }} />
        <button className="split-control-btn" onClick={() => split.deactivate()} title="Close split view">
          <svg viewBox="0 0 16 16"><path d="M4 4l8 8M12 4l-8 8" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/></svg>
        </button>
      </div>

      {/* Split panels */}
      <div
        ref={containerRef}
        className={`split-view split-view--${isVertical ? 'vertical' : 'horizontal'}`}
      >
        <SplitPanel
          panel={panel1}
          tab={tab1}
          isActive={split.activePanel === panel1.id}
          onActivate={() => split.setActivePanel(panel1.id)}
          onClose={() => split.closePanel(panel1.id)}
          style={{ [isVertical ? 'width' : 'height']: size1, flexShrink: 0 }}
        />
        <div
          className={`split-divider split-divider--${isVertical ? 'vertical' : 'horizontal'} ${isResizing ? 'split-divider--active' : ''}`}
          onMouseDown={handleDividerDown}
          onDoubleClick={() => split.setRatio(0.5)}
        />
        <SplitPanel
          panel={panel2}
          tab={tab2}
          isActive={split.activePanel === panel2.id}
          onActivate={() => split.setActivePanel(panel2.id)}
          onClose={() => split.closePanel(panel2.id)}
          style={{ flex: 1 }}
        />
      </div>
    </div>
  );
};

interface SplitPanelProps {
  panel: { id: string; tabId: string; url: string };
  tab: any;
  isActive: boolean;
  onActivate: () => void;
  onClose: () => void;
  style: React.CSSProperties;
}

const SplitPanel: React.FC<SplitPanelProps> = ({ panel, tab, isActive, onActivate, onClose, style }) => {
  const url = tab?.url || panel.url || 'about:blank';
  const title = tab?.title || 'Loading...';

  return (
    <div
      className={`split-panel ${isActive ? 'split-panel--active' : ''}`}
      style={style}
      onClick={onActivate}
    >
      <div className="split-panel-toolbar">
        <button className="split-panel-nav-btn" disabled title="Back">
          <svg width="12" height="12" viewBox="0 0 12 12"><path d="M8 2L4 6l4 4" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" fill="none"/></svg>
        </button>
        <button className="split-panel-nav-btn" disabled title="Forward">
          <svg width="12" height="12" viewBox="0 0 12 12"><path d="M4 2l4 4-4 4" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" fill="none"/></svg>
        </button>
        <button className="split-panel-nav-btn" title="Reload">
          <svg width="12" height="12" viewBox="0 0 12 12"><path d="M10 6A4 4 0 1 1 6 2" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" fill="none"/><path d="M6 0l2 2-2 2" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" fill="none"/></svg>
        </button>
        <div className="split-panel-url" title={url}>
          {(() => { try { return new URL(url).hostname; } catch { return url; } })()}
        </div>
        <button className="split-panel-close" onClick={onClose} title="Close panel">
          <svg width="10" height="10" viewBox="0 0 10 10"><path d="M2 2l6 6M8 2l-6 6" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round"/></svg>
        </button>
      </div>

      {tab?.isLoading && <div className="split-panel-loading" />}

      <webview
        className="split-panel-webview"
        src={url}
        partition="persist:default"
        style={{ flex: 1 }}
      />
    </div>
  );
};
