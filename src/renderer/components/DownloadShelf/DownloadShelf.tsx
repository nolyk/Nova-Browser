import React from 'react';
import { useBrowserStore } from '../../store/browserStore';
import { DownloadItem } from '../../../shared/types';
import './DownloadShelf.css';

export const DownloadShelf: React.FC = () => {
  const { downloads, showDownloadShelf, setShowDownloadShelf, updateDownload } = useBrowserStore();

  if (!showDownloadShelf || downloads.length === 0) return null;

  const recentDownloads = downloads.slice(0, 5);

  const formatBytes = (bytes: number): string => {
    if (bytes === 0) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + ' ' + sizes[i];
  };

  const formatSpeed = (bytesPerSecond: number): string => {
    return formatBytes(bytesPerSecond) + '/s';
  };

  const getProgress = (dl: DownloadItem): number => {
    if (dl.totalBytes === 0) return 0;
    return Math.round((dl.receivedBytes / dl.totalBytes) * 100);
  };

  const handlePause = async (id: string) => {
    if (window.electronAPI) await window.electronAPI.downloadsPause(id);
  };

  const handleResume = async (id: string) => {
    if (window.electronAPI) await window.electronAPI.downloadsResume(id);
  };

  const handleCancel = async (id: string) => {
    if (window.electronAPI) await window.electronAPI.downloadsCancel(id);
  };

  const handleOpenFile = async (id: string) => {
    if (window.electronAPI) await window.electronAPI.downloadsOpenFile(id);
  };

  const handleOpenFolder = async (id: string) => {
    if (window.electronAPI) await window.electronAPI.downloadsOpenFolder(id);
  };

  return (
    <div className="download-shelf animate-slide-up">
      <div className="download-shelf-items">
        {recentDownloads.map(dl => (
          <div key={dl.id} className={`download-shelf-item ${dl.isDangerous ? 'dangerous' : ''}`}>
            <div className="download-item-info">
              <span className="download-item-filename" title={dl.filename}>{dl.filename}</span>
              {dl.state === 'progressing' && (
                <div className="download-item-progress">
                  <div className="progress-bar">
                    <div className="progress-bar-fill" style={{ width: `${getProgress(dl)}%` }} />
                  </div>
                  <span className="download-item-stats">
                    {formatBytes(dl.receivedBytes)} / {formatBytes(dl.totalBytes)} — {formatSpeed(dl.speed)}
                  </span>
                </div>
              )}
              {dl.state === 'completed' && <span className="download-item-status completed">Completed</span>}
              {dl.state === 'cancelled' && <span className="download-item-status cancelled">Cancelled</span>}
              {dl.state === 'paused' && <span className="download-item-status paused">Paused</span>}
              {dl.state === 'failed' && <span className="download-item-status failed">Failed</span>}
              {dl.isDangerous && <span className="download-item-warning">⚠️ This file may be dangerous</span>}
            </div>
            <div className="download-item-actions">
              {dl.state === 'progressing' && (
                <>
                  <button className="icon-btn" onClick={() => handlePause(dl.id)} title="Pause">
                    <svg width="12" height="12" viewBox="0 0 12 12"><rect x="2" y="2" width="3" height="8" fill="currentColor"/><rect x="7" y="2" width="3" height="8" fill="currentColor"/></svg>
                  </button>
                  <button className="icon-btn" onClick={() => handleCancel(dl.id)} title="Cancel">
                    <svg width="12" height="12" viewBox="0 0 12 12"><path d="M2 2l8 8M10 2l-8 8" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/></svg>
                  </button>
                </>
              )}
              {dl.state === 'paused' && (
                <button className="icon-btn" onClick={() => handleResume(dl.id)} title="Resume">
                  <svg width="12" height="12" viewBox="0 0 12 12"><polygon points="3,1 10,6 3,11" fill="currentColor"/></svg>
                </button>
              )}
              {dl.state === 'completed' && (
                <>
                  <button className="icon-btn" onClick={() => handleOpenFile(dl.id)} title="Open file">
                    <svg width="12" height="12" viewBox="0 0 12 12"><path d="M2 10V2h3l1 1h4v7H2z" fill="none" stroke="currentColor" strokeWidth="1.2"/></svg>
                  </button>
                  <button className="icon-btn" onClick={() => handleOpenFolder(dl.id)} title="Open folder">
                    <svg width="12" height="12" viewBox="0 0 12 12"><path d="M1 3h3l1 1h5v6H1V3z" fill="none" stroke="currentColor" strokeWidth="1.2"/><path d="M1 5h10" stroke="currentColor" strokeWidth="1.2"/></svg>
                  </button>
                </>
              )}
            </div>
          </div>
        ))}
      </div>
      <button className="download-shelf-close icon-btn" onClick={() => setShowDownloadShelf(false)} title="Close" aria-label="Close download shelf">
        <svg width="12" height="12" viewBox="0 0 12 12"><path d="M2 2l8 8M10 2l-8 8" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/></svg>
      </button>
    </div>
  );
};
