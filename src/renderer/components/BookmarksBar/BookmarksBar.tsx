import React, { useState, useEffect } from 'react';
import { Bookmark } from '../../../shared/types';
import { useBrowserStore } from '../../store/browserStore';
import './BookmarksBar.css';

export const BookmarksBar: React.FC = () => {
  const [bookmarks, setBookmarks] = useState<Bookmark[]>([]);
  const { createTab } = useBrowserStore();

  useEffect(() => {
    loadBookmarks();
  }, []);

  const loadBookmarks = async () => {
    if (window.electronAPI) {
      const items = await window.electronAPI.bookmarksGetBarItems();
      setBookmarks(items || []);
    }
  };

  const handleClick = (bookmark: Bookmark) => {
    if (!bookmark.isFolder && bookmark.url) {
      document.dispatchEvent(new CustomEvent('nova:navigate', { detail: { url: bookmark.url } }));
    }
  };

  const handleMiddleClick = (e: React.MouseEvent, bookmark: Bookmark) => {
    if (e.button === 1 && !bookmark.isFolder && bookmark.url) {
      e.preventDefault();
      createTab(bookmark.url, false);
    }
  };

  return (
    <div className="bookmarks-bar" role="toolbar" aria-label="Bookmarks bar">
      {bookmarks.length === 0 ? (
        <span className="bookmarks-bar-empty">Bookmarks bar is empty. Add bookmarks with Ctrl+D</span>
      ) : (
        bookmarks.map(bookmark => (
          <button
            key={bookmark.id}
            className="bookmarks-bar-item"
            onClick={() => handleClick(bookmark)}
            onMouseDown={(e) => handleMiddleClick(e, bookmark)}
            title={bookmark.url || bookmark.title}
          >
            {bookmark.favicon ? (
              <img src={bookmark.favicon} alt="" width={16} height={16} className="bookmark-favicon" onError={(e) => { (e.target as HTMLImageElement).style.display = 'none'; }} />
            ) : bookmark.isFolder ? (
              <svg width="14" height="14" viewBox="0 0 16 16"><path d="M2 3h4l2 2h6v8H2V3z" fill="none" stroke="currentColor" strokeWidth="1.3"/></svg>
            ) : (
              <svg width="14" height="14" viewBox="0 0 16 16"><circle cx="8" cy="8" r="6" fill="none" stroke="currentColor" strokeWidth="1.3" opacity="0.4"/></svg>
            )}
            <span className="bookmark-title">{bookmark.title}</span>
          </button>
        ))
      )}
    </div>
  );
};
