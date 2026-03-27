import React, { useState, useEffect } from 'react';
import { DownloadItem } from '../../../shared/types';
import './Downloads.css';

export const Downloads: React.FC = () => {
  const [downloads, setDownloads] = useState<DownloadItem[]>([]);

  useEffect(() => {
    loadDownloads();
  }, []);

  const loadDownloads = async () => {
    if (window.electronAPI) {
      const items = await window.electronAPI.downloadsGetAll();
      setDownloads(items || []);
    }
  };

  const formatBytes = (bytes: number): string => {
    if (bytes === 0) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + ' ' + sizes[i];
  };

  const formatDate = (ts: number): string => {
    return new Date(ts).toLocaleString();
  };

  const getProgress = (dl: DownloadItem): number => {
    if (dl.totalBytes === 0) return 0;
    return Math.round((dl.receivedBytes / dl.totalBytes) * 100);
  };

  const handlePause = async (id: string) => { if (window.electronAPI) { await window.electronAPI.downloadsPause(id); loadDownloads(); } };
  const handleResume = async (id: string) => { if (window.electronAPI) { await window.electronAPI.downloadsResume(id); loadDownloads(); } };
  const handleCancel = async (id: string) => { if (window.electronAPI) { await window.electronAPI.downloadsCancel(id); loadDownloads(); } };
  const handleOpenFile = async (id: string) => { if (window.electronAPI) await window.electronAPI.downloadsOpenFile(id); };
  const handleOpenFolder = async (id: string) => { if (window.electronAPI) await window.electronAPI.downloadsOpenFolder(id); };
  const handleClear = async () => { if (window.electronAPI) { await window.electronAPI.downloadsClear(); loadDownloads(); } };

  const statusIcon = (state: string) => {
    switch (state) {
      case 'completed': return <svg width="16" height="16" viewBox="0 0 16 16"><circle cx="8" cy="8" r="7" fill="none" stroke="var(--success-color)" strokeWidth="1.5"/><path d="M5 8l2 2 4-4" fill="none" stroke="var(--success-color)" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/></svg>;
      case 'cancelled': return <svg width="16" height="16" viewBox="0 0 16 16"><circle cx="8" cy="8" r="7" fill="none" stroke="var(--text-tertiary)" strokeWidth="1.5"/><path d="M5 5l6 6M11 5l-6 6" stroke="var(--text-tertiary)" strokeWidth="1.5" strokeLinecap="round"/></svg>;
      case 'failed': return <svg width="16" height="16" viewBox="0 0 16 16"><circle cx="8" cy="8" r="7" fill="none" stroke="var(--error-color)" strokeWidth="1.5"/><path d="M8 4v5M8 11v1" stroke="var(--error-color)" strokeWidth="1.5" strokeLinecap="round"/></svg>;
      case 'paused': return <svg width="16" height="16" viewBox="0 0 16 16"><circle cx="8" cy="8" r="7" fill="none" stroke="var(--warning-color)" strokeWidth="1.5"/><rect x="5" y="5" width="2" height="6" fill="var(--warning-color)"/><rect x="9" y="5" width="2" height="6" fill="var(--warning-color)"/></svg>;
      default: return <div className="spinner" />;
    }
  };

  return (
    <div className="downloads-page">
      <div className="downloads-header">
        <h1>Downloads</h1>
        <button className="btn btn-secondary" onClick={handleClear}>Clear all</button>
      </div>
      <div className="downloads-content">
        {downloads.length === 0 ? (
          <div className="empty-state">
            <svg width="48" height="48" viewBox="0 0 48 48"><path d="M24 8v20M16 20l8 8 8-8M10 32h28" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" fill="none"/></svg>
            <p>No downloads yet</p>
          </div>
        ) : (
          downloads.map(dl => (
            <div key={dl.id} className={`download-entry ${dl.isDangerous ? 'dangerous' : ''}`}>
              <div className="download-entry-icon">{statusIcon(dl.state)}</div>
              <div className="download-entry-info">
                <div className="download-entry-name">{dl.filename}</div>
                <div className="download-entry-details">
                  {dl.state === 'progressing' && (
                    <>
                      <div className="progress-bar" style={{ width: 200 }}>
                        <div className="progress-bar-fill" style={{ width: `${getProgress(dl)}%` }} />
                      </div>
                      <span>{formatBytes(dl.receivedBytes)} / {formatBytes(dl.totalBytes)} ({getProgress(dl)}%)</span>
                    </>
                  )}
                  {dl.state === 'completed' && <span>{formatBytes(dl.totalBytes)} — {formatDate(dl.endTime || dl.startTime)}</span>}
                  {dl.state === 'cancelled' && <span>Cancelled</span>}
                  {dl.state === 'paused' && <span>Paused — {formatBytes(dl.receivedBytes)} / {formatBytes(dl.totalBytes)}</span>}
                  {dl.state === 'failed' && <span>Failed</span>}
                </div>
                <div className="download-entry-url">{dl.url}</div>
                {dl.isDangerous && <div className="download-entry-warning">This file may be dangerous</div>}
              </div>
              <div className="download-entry-actions">
                {dl.state === 'progressing' && (
                  <>
                    <button className="btn btn-ghost" onClick={() => handlePause(dl.id)}>Pause</button>
                    <button className="btn btn-ghost" onClick={() => handleCancel(dl.id)}>Cancel</button>
                  </>
                )}
                {dl.state === 'paused' && <button className="btn btn-ghost" onClick={() => handleResume(dl.id)}>Resume</button>}
                {dl.state === 'completed' && (
                  <>
                    <button className="btn btn-ghost" onClick={() => handleOpenFile(dl.id)}>Open</button>
                    <button className="btn btn-ghost" onClick={() => handleOpenFolder(dl.id)}>Show in folder</button>
                  </>
                )}
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
};
