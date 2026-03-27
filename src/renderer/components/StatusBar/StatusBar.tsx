import React from 'react';
import { useBrowserStore } from '../../store/browserStore';
import { ZOOM_DEFAULT } from '../../../shared/constants';
import './StatusBar.css';

export const StatusBar: React.FC = () => {
  const { tabs, activeTabId, hoveredLink, showStatusBar } = useBrowserStore();

  if (!showStatusBar) return null;

  const activeTab = tabs.find(t => t.id === activeTabId);
  const zoomLevel = activeTab?.zoomLevel || ZOOM_DEFAULT;

  return (
    <div className="status-bar" role="status" aria-label="Status bar">
      <div className="status-bar-left">
        {hoveredLink && (
          <span className="status-bar-link" title={hoveredLink}>{hoveredLink}</span>
        )}
        {!hoveredLink && activeTab?.isLoading && (
          <span className="status-bar-loading">Loading...</span>
        )}
      </div>
      <div className="status-bar-right">
        {zoomLevel !== ZOOM_DEFAULT && (
          <span className="status-bar-zoom">{zoomLevel}%</span>
        )}
      </div>
    </div>
  );
};
