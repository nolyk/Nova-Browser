import React, { useState, useEffect } from 'react';
import { SavedPassword } from '../../../shared/types';
import './Passwords.css';

export const Passwords: React.FC = () => {
  const [passwords, setPasswords] = useState<SavedPassword[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [showPassword, setShowPassword] = useState<Set<string>>(new Set());
  const [editDialog, setEditDialog] = useState<{ password: SavedPassword; isNew: boolean } | null>(null);
  const [editUrl, setEditUrl] = useState('');
  const [editUsername, setEditUsername] = useState('');
  const [editPassword, setEditPassword] = useState('');
  const [masterAuthenticated, setMasterAuthenticated] = useState(false);

  useEffect(() => { loadPasswords(); }, []);

  const loadPasswords = async () => {
    if (window.electronAPI) {
      const data = await window.electronAPI.passwordsGetAll();
      setPasswords(data || []);
    }
  };

  const handleToggleShow = (id: string) => {
    setShowPassword(prev => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Delete this saved password?')) return;
    if (window.electronAPI) {
      await window.electronAPI.passwordsDelete(id);
      loadPasswords();
    }
  };

  const handleEdit = (pw: SavedPassword) => {
    setEditDialog({ password: pw, isNew: false });
    setEditUrl(pw.url);
    setEditUsername(pw.username);
    setEditPassword(pw.password);
  };

  const handleAddNew = () => {
    setEditDialog({
      password: { id: '', url: '', hostname: '', username: '', password: '', dateCreated: 0, dateLastUsed: 0 },
      isNew: true,
    });
    setEditUrl('');
    setEditUsername('');
    setEditPassword('');
  };

  const handleSave = async () => {
    if (!editDialog) return;
    if (window.electronAPI) {
      if (editDialog.isNew) {
        await window.electronAPI.passwordsAdd(editUrl, editUsername, editPassword);
      } else {
        await window.electronAPI.passwordsUpdate(editDialog.password.id, { username: editUsername, password: editPassword });
      }
      setEditDialog(null);
      loadPasswords();
    }
  };

  const handleGeneratePassword = async () => {
    if (window.electronAPI) {
      const generated = await window.electronAPI.passwordsGenerate();
      setEditPassword(generated);
    }
  };

  const handleCopyPassword = (password: string) => {
    navigator.clipboard.writeText(password);
  };

  const filtered = passwords.filter(pw =>
    !searchQuery || pw.hostname.includes(searchQuery.toLowerCase()) || pw.username.includes(searchQuery.toLowerCase())
  );

  return (
    <div className="passwords-page">
      <div className="passwords-header">
        <h1>Passwords</h1>
        <div className="passwords-actions">
          <input
            type="text"
            className="passwords-search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search passwords..."
          />
          <button className="btn btn-primary" onClick={handleAddNew}>Add Password</button>
        </div>
      </div>

      <div className="passwords-content">
        {filtered.length === 0 ? (
          <div className="empty-state">
            <svg width="48" height="48" viewBox="0 0 48 48"><rect x="14" y="20" width="20" height="16" rx="2" fill="none" stroke="currentColor" strokeWidth="2"/><path d="M18 20v-4a6 6 0 0112 0v4" fill="none" stroke="currentColor" strokeWidth="2"/><circle cx="24" cy="28" r="2" fill="currentColor"/><path d="M24 30v3" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/></svg>
            <p>No saved passwords</p>
          </div>
        ) : (
          <table className="passwords-table">
            <thead>
              <tr>
                <th>Website</th>
                <th>Username</th>
                <th>Password</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map(pw => (
                <tr key={pw.id}>
                  <td>
                    <div className="pw-site">
                      <img
                        src={`https://www.google.com/s2/favicons?domain=${pw.hostname}&sz=16`}
                        alt="" width={16} height={16}
                        onError={(e) => { (e.target as HTMLImageElement).style.display = 'none'; }}
                      />
                      <span>{pw.hostname}</span>
                    </div>
                  </td>
                  <td><span className="pw-username">{pw.username}</span></td>
                  <td>
                    <div className="pw-password-cell">
                      <span className="pw-password">
                        {showPassword.has(pw.id) ? pw.password : '••••••••'}
                      </span>
                      <button className="icon-btn" onClick={() => handleToggleShow(pw.id)} title={showPassword.has(pw.id) ? 'Hide' : 'Show'}>
                        {showPassword.has(pw.id) ? (
                          <svg width="14" height="14" viewBox="0 0 16 16"><path d="M2 8s2.5-5 6-5 6 5 6 5-2.5 5-6 5-6-5-6-5z" fill="none" stroke="currentColor" strokeWidth="1.3"/><circle cx="8" cy="8" r="2" fill="none" stroke="currentColor" strokeWidth="1.3"/><path d="M3 3l10 10" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round"/></svg>
                        ) : (
                          <svg width="14" height="14" viewBox="0 0 16 16"><path d="M2 8s2.5-5 6-5 6 5 6 5-2.5 5-6 5-6-5-6-5z" fill="none" stroke="currentColor" strokeWidth="1.3"/><circle cx="8" cy="8" r="2" fill="none" stroke="currentColor" strokeWidth="1.3"/></svg>
                        )}
                      </button>
                      <button className="icon-btn" onClick={() => handleCopyPassword(pw.password)} title="Copy">
                        <svg width="14" height="14" viewBox="0 0 16 16"><rect x="5" y="5" width="8" height="8" rx="1" fill="none" stroke="currentColor" strokeWidth="1.3"/><path d="M3 11V3a1 1 0 011-1h8" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round"/></svg>
                      </button>
                    </div>
                  </td>
                  <td>
                    <div className="pw-actions">
                      <button className="icon-btn" onClick={() => handleEdit(pw)} title="Edit">
                        <svg width="14" height="14" viewBox="0 0 14 14"><path d="M10 2l2 2-7 7H3V9l7-7z" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round"/></svg>
                      </button>
                      <button className="icon-btn" onClick={() => handleDelete(pw.id)} title="Delete">
                        <svg width="14" height="14" viewBox="0 0 14 14"><path d="M3 4h8l-1 8H4L3 4zM5 4V2h4v2M2 4h10" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" fill="none"/></svg>
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {/* Edit Dialog */}
      {editDialog && (
        <div className="dialog-overlay" onClick={() => setEditDialog(null)}>
          <div className="dialog" onClick={e => e.stopPropagation()}>
            <div className="dialog-header">
              <h2>{editDialog.isNew ? 'Add Password' : 'Edit Password'}</h2>
              <button className="icon-btn" onClick={() => setEditDialog(null)}><svg width="14" height="14" viewBox="0 0 14 14"><path d="M2 2l10 10M12 2L2 12" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/></svg></button>
            </div>
            <div className="dialog-body">
              {editDialog.isNew && (
                <div className="form-group">
                  <label className="form-label">Website URL</label>
                  <input className="form-input" type="text" value={editUrl} onChange={e => setEditUrl(e.target.value)} placeholder="https://example.com" />
                </div>
              )}
              <div className="form-group">
                <label className="form-label">Username</label>
                <input className="form-input" type="text" value={editUsername} onChange={e => setEditUsername(e.target.value)} />
              </div>
              <div className="form-group">
                <label className="form-label">Password</label>
                <div style={{ display: 'flex', gap: 8 }}>
                  <input className="form-input" type="text" value={editPassword} onChange={e => setEditPassword(e.target.value)} style={{ flex: 1 }} />
                  <button className="btn btn-secondary" onClick={handleGeneratePassword} type="button">Generate</button>
                </div>
              </div>
            </div>
            <div className="dialog-footer">
              <button className="btn btn-secondary" onClick={() => setEditDialog(null)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleSave}>Save</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
