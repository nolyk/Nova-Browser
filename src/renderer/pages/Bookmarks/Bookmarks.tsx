import React, { useState, useEffect, useCallback } from 'react';
import { Bookmark } from '../../../shared/types';
import { BOOKMARK_BAR_ID, BOOKMARK_OTHER_ID } from '../../../shared/constants';
import './Bookmarks.css';

export const Bookmarks: React.FC = () => {
  const [tree, setTree] = useState<Bookmark[]>([]);
  const [selectedFolder, setSelectedFolder] = useState<string>(BOOKMARK_BAR_ID);
  const [selectedBookmark, setSelectedBookmark] = useState<Bookmark | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<Bookmark[] | null>(null);
  const [editDialog, setEditDialog] = useState<{ bookmark: Bookmark; isNew: boolean } | null>(null);
  const [editTitle, setEditTitle] = useState('');
  const [editUrl, setEditUrl] = useState('');
  const [editFolder, setEditFolder] = useState<string>(BOOKMARK_BAR_ID);

  useEffect(() => { loadBookmarks(); }, []);

  const loadBookmarks = async () => {
    if (window.electronAPI) {
      const data = await window.electronAPI.bookmarksGetAll();
      setTree(data || []);
    }
  };

  const handleSearch = async (query: string) => {
    setSearchQuery(query);
    if (!query.trim()) { setSearchResults(null); return; }
    if (window.electronAPI) {
      const results = await window.electronAPI.bookmarksSearch(query);
      setSearchResults(results || []);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Delete this bookmark?')) return;
    if (window.electronAPI) {
      await window.electronAPI.bookmarksDelete(id);
      loadBookmarks();
    }
  };

  const handleOpenEdit = (bookmark: Bookmark, isNew: boolean = false) => {
    setEditDialog({ bookmark, isNew });
    setEditTitle(isNew ? '' : bookmark.title);
    setEditUrl(isNew ? '' : bookmark.url);
    setEditFolder(isNew ? selectedFolder : (bookmark.parentId || BOOKMARK_BAR_ID));
  };

  const handleSaveEdit = async () => {
    if (!editDialog) return;
    if (window.electronAPI) {
      if (editDialog.isNew) {
        await window.electronAPI.bookmarksAdd(editTitle, editUrl, editFolder);
      } else {
        await window.electronAPI.bookmarksUpdate(editDialog.bookmark.id, { title: editTitle, url: editUrl, parentId: editFolder });
      }
      setEditDialog(null);
      loadBookmarks();
    }
  };

  const handleImport = async () => {
    if (window.electronAPI) {
      const count = await window.electronAPI.bookmarksImport();
      if (count > 0) {
        alert(`Imported ${count} bookmarks`);
        loadBookmarks();
      }
    }
  };

  const handleExport = async () => {
    if (window.electronAPI) {
      await window.electronAPI.bookmarksExport();
    }
  };

  const handleOpenUrl = (url: string) => {
    document.dispatchEvent(new CustomEvent('nova:navigate', { detail: { url } }));
  };

  const getFolders = (items: Bookmark[]): Bookmark[] => {
    const folders: Bookmark[] = [];
    const traverse = (list: Bookmark[]) => {
      list.forEach(item => {
        if (item.isFolder) {
          folders.push(item);
          if (item.children) traverse(item.children);
        }
      });
    };
    traverse(items);
    return folders;
  };

  const getCurrentFolderItems = (): Bookmark[] => {
    const findFolder = (items: Bookmark[], id: string): Bookmark | null => {
      for (const item of items) {
        if (item.id === id) return item;
        if (item.children) {
          const found = findFolder(item.children, id);
          if (found) return found;
        }
      }
      return null;
    };

    for (const root of tree) {
      const folder = findFolder([root], selectedFolder);
      if (folder?.children) return folder.children;
    }
    return [];
  };

  const folders = getFolders(tree);
  const items = searchResults || getCurrentFolderItems();

  const renderFolderTree = (bookmarks: Bookmark[], depth: number = 0) => {
    return bookmarks.filter(b => b.isFolder).map(folder => (
      <div key={folder.id}>
        <button
          className={`bookmark-folder-item ${selectedFolder === folder.id ? 'active' : ''}`}
          style={{ paddingLeft: 12 + depth * 16 }}
          onClick={() => { setSelectedFolder(folder.id); setSearchResults(null); setSearchQuery(''); }}
        >
          <svg width="14" height="14" viewBox="0 0 16 16"><path d="M2 3h4l2 2h6v8H2V3z" fill="none" stroke="currentColor" strokeWidth="1.3"/></svg>
          <span>{folder.title}</span>
        </button>
        {folder.children && renderFolderTree(folder.children, depth + 1)}
      </div>
    ));
  };

  return (
    <div className="bookmarks-page">
      <div className="bookmarks-sidebar">
        <div className="bookmarks-sidebar-header">
          <h2>Bookmarks</h2>
        </div>
        <div className="bookmarks-folder-tree">
          {tree.map(root => root.children ? renderFolderTree(root.children) : null)}
        </div>
        <div className="bookmarks-sidebar-actions">
          <button className="btn btn-ghost" onClick={handleImport}>Import</button>
          <button className="btn btn-ghost" onClick={handleExport}>Export</button>
        </div>
      </div>
      <div className="bookmarks-main">
        <div className="bookmarks-toolbar">
          <input
            type="text"
            className="bookmarks-search"
            value={searchQuery}
            onChange={(e) => handleSearch(e.target.value)}
            placeholder="Search bookmarks..."
          />
          <button className="btn btn-primary" onClick={() => handleOpenEdit({ id: '', title: '', url: '', favicon: '', parentId: selectedFolder, isFolder: false, dateAdded: 0, dateModified: 0, sortOrder: 0 }, true)}>
            Add Bookmark
          </button>
          <button className="btn btn-secondary" onClick={() => {
            if (window.electronAPI) {
              window.electronAPI.bookmarksAdd('New Folder', '', selectedFolder, '', true).then(() => loadBookmarks());
            }
          }}>
            New Folder
          </button>
        </div>
        <div className="bookmarks-list">
          {items.length === 0 ? (
            <div className="empty-state">
              <svg width="48" height="48" viewBox="0 0 48 48"><path d="M12 6h24a2 2 0 012 2v32l-14-8-14 8V8a2 2 0 012-2z" fill="none" stroke="currentColor" strokeWidth="2"/></svg>
              <p>No bookmarks in this folder</p>
            </div>
          ) : (
            items.map(item => (
              <div key={item.id} className="bookmark-item" onDoubleClick={() => item.isFolder ? setSelectedFolder(item.id) : handleOpenUrl(item.url)}>
                <div className="bookmark-item-icon">
                  {item.isFolder ? (
                    <svg width="16" height="16" viewBox="0 0 16 16"><path d="M2 3h4l2 2h6v8H2V3z" fill="none" stroke="currentColor" strokeWidth="1.3"/></svg>
                  ) : item.favicon ? (
                    <img src={item.favicon} alt="" width={16} height={16} onError={(e) => { (e.target as HTMLImageElement).style.display = 'none'; }} />
                  ) : (
                    <svg width="16" height="16" viewBox="0 0 16 16"><circle cx="8" cy="8" r="6" fill="none" stroke="currentColor" strokeWidth="1.3" opacity="0.4"/></svg>
                  )}
                </div>
                <div className="bookmark-item-info">
                  <span className="bookmark-item-title">{item.title}</span>
                  {!item.isFolder && <span className="bookmark-item-url">{item.url}</span>}
                </div>
                <div className="bookmark-item-actions">
                  <button className="icon-btn" onClick={() => handleOpenEdit(item)} title="Edit">
                    <svg width="14" height="14" viewBox="0 0 14 14"><path d="M10 2l2 2-7 7H3V9l7-7z" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round"/></svg>
                  </button>
                  <button className="icon-btn" onClick={() => handleDelete(item.id)} title="Delete">
                    <svg width="14" height="14" viewBox="0 0 14 14"><path d="M3 4h8l-1 8H4L3 4zM5 4V2h4v2M2 4h10" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" fill="none"/></svg>
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      {/* Edit Dialog */}
      {editDialog && (
        <div className="dialog-overlay" onClick={() => setEditDialog(null)}>
          <div className="dialog" onClick={e => e.stopPropagation()}>
            <div className="dialog-header">
              <h2>{editDialog.isNew ? 'Add Bookmark' : 'Edit Bookmark'}</h2>
              <button className="icon-btn" onClick={() => setEditDialog(null)}><svg width="14" height="14" viewBox="0 0 14 14"><path d="M2 2l10 10M12 2L2 12" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/></svg></button>
            </div>
            <div className="dialog-body">
              <div className="form-group">
                <label className="form-label">Name</label>
                <input className="form-input" type="text" value={editTitle} onChange={e => setEditTitle(e.target.value)} autoFocus />
              </div>
              {!editDialog.bookmark.isFolder && (
                <div className="form-group">
                  <label className="form-label">URL</label>
                  <input className="form-input" type="text" value={editUrl} onChange={e => setEditUrl(e.target.value)} />
                </div>
              )}
              <div className="form-group">
                <label className="form-label">Folder</label>
                <select className="select" value={editFolder} onChange={e => setEditFolder(e.target.value)} style={{ width: '100%' }}>
                  {folders.map(f => <option key={f.id} value={f.id}>{f.title}</option>)}
                </select>
              </div>
            </div>
            <div className="dialog-footer">
              <button className="btn btn-secondary" onClick={() => setEditDialog(null)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleSaveEdit}>Save</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
