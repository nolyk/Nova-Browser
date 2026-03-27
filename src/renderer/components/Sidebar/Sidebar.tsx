import React, { useState, useEffect } from 'react';
import { useBrowserStore } from '../../store/browserStore';
import { HistoryEntry, Bookmark, DownloadItem } from '../../../shared/types';
import './Sidebar.css';

export const Sidebar: React.FC = () => {
  const { showSidebar, sidebarPanel, setShowSidebar, createTab } = useBrowserStore();
  const [historyEntries, setHistoryEntries] = useState<HistoryEntry[]>([]);
  const [bookmarks, setBookmarks] = useState<Bookmark[]>([]);
  const [downloads, setDownloads] = useState<DownloadItem[]>([]);

  useEffect(() => {
    if (!showSidebar || !window.electronAPI) return;
    if (sidebarPanel === 'history') {
      window.electronAPI.historyGet(30).then((data: any) => setHistoryEntries(data || []));
    } else if (sidebarPanel === 'bookmarks') {
      window.electronAPI.bookmarksGetBarItems().then((data: any) => setBookmarks(data || []));
    } else if (sidebarPanel === 'downloads') {
      window.electronAPI.downloadsGetAll().then((data: any) => setDownloads(data || []));
    }
  }, [showSidebar, sidebarPanel]);

  if (!showSidebar) return null;

  const handleOpenUrl = (url: string) => {
    document.dispatchEvent(new CustomEvent('nova:navigate', { detail: { url } }));
  };

  const renderContent = () => {
    switch (sidebarPanel) {
      case 'history':
        return (
          <div className="sidebar-list">
            {historyEntries.map(entry => (
              <button key={entry.id} className="sidebar-list-item" onClick={() => handleOpenUrl(entry.url)} title={entry.url}>
                {entry.favicon && <img src={entry.favicon} alt="" width={16} height={16} onError={(e) => { (e.target as HTMLImageElement).style.display = 'none'; }} />}
                <span>{entry.title || entry.url}</span>
              </button>
            ))}
            {historyEntries.length === 0 && <div className="sidebar-empty">No history</div>}
          </div>
        );
      case 'bookmarks':
        return (
          <div className="sidebar-list">
            {bookmarks.filter(b => !b.isFolder).map(bm => (
              <button key={bm.id} className="sidebar-list-item" onClick={() => handleOpenUrl(bm.url)} title={bm.url}>
                {bm.favicon && <img src={bm.favicon} alt="" width={16} height={16} onError={(e) => { (e.target as HTMLImageElement).style.display = 'none'; }} />}
                <span>{bm.title}</span>
              </button>
            ))}
            {bookmarks.length === 0 && <div className="sidebar-empty">No bookmarks</div>}
          </div>
        );
      case 'downloads':
        return (
          <div className="sidebar-list">
            {downloads.map(dl => (
              <div key={dl.id} className="sidebar-download-item">
                <span className="sidebar-download-name">{dl.filename}</span>
                <span className={`sidebar-download-status ${dl.state}`}>{dl.state}</span>
              </div>
            ))}
            {downloads.length === 0 && <div className="sidebar-empty">No downloads</div>}
          </div>
        );
      default:
        return <div className="sidebar-empty">Select a panel</div>;
    }
  };

  return (
    <div className="sidebar animate-fade-in">
      <div className="sidebar-header">
        <h3>{sidebarPanel === 'history' ? 'History' : sidebarPanel === 'bookmarks' ? 'Bookmarks' : 'Downloads'}</h3>
        <button className="icon-btn" onClick={() => setShowSidebar(false)} aria-label="Close sidebar">
          <svg width="14" height="14" viewBox="0 0 14 14"><path d="M2 2l10 10M12 2L2 12" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/></svg>
        </button>
      </div>
      {renderContent()}
      <div className="sidebar-footer">
        <button className="btn btn-ghost" onClick={() => {
          if (sidebarPanel === 'history') createTab('nova://history', true);
          else if (sidebarPanel === 'bookmarks') createTab('nova://bookmarks', true);
          else if (sidebarPanel === 'downloads') createTab('nova://downloads', true);
          setShowSidebar(false);
        }}>
          View all
        </button>
      </div>
    </div>
  );
};
