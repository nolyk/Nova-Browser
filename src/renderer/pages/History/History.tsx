import React, { useState, useEffect, useCallback } from 'react';
import { HistoryEntry } from '../../../shared/types';
import { useBrowserStore } from '../../store/browserStore';
import './History.css';

export const History: React.FC = () => {
  const [entries, setEntries] = useState<HistoryEntry[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const { createTab } = useBrowserStore();

  useEffect(() => {
    loadHistory();
  }, []);

  const loadHistory = async (query?: string) => {
    if (window.electronAPI) {
      const results = await window.electronAPI.historyGet(200, 0, query);
      setEntries(results || []);
    }
  };

  const handleSearch = useCallback((query: string) => {
    setSearchQuery(query);
    loadHistory(query || undefined);
  }, []);

  const handleDeleteSelected = async () => {
    if (selectedIds.size === 0) return;
    if (window.electronAPI) {
      await window.electronAPI.historyDelete(Array.from(selectedIds));
      setSelectedIds(new Set());
      loadHistory(searchQuery || undefined);
    }
  };

  const handleClearAll = async (timeRange: string) => {
    if (!confirm(`Clear ${timeRange === 'all' ? 'all' : timeRange} history?`)) return;
    if (window.electronAPI) {
      await window.electronAPI.historyClear(timeRange);
      loadHistory();
    }
  };

  const handleToggleSelect = (id: string) => {
    setSelectedIds(prev => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const handleOpenUrl = (url: string) => {
    document.dispatchEvent(new CustomEvent('nova:navigate', { detail: { url } }));
  };

  const formatDate = (timestamp: number): string => {
    const date = new Date(timestamp);
    const now = new Date();
    const isToday = date.toDateString() === now.toDateString();
    const isYesterday = new Date(now.getTime() - 86400000).toDateString() === date.toDateString();

    if (isToday) return 'Today';
    if (isYesterday) return 'Yesterday';
    return date.toLocaleDateString(undefined, { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' });
  };

  const formatTime = (timestamp: number): string => {
    return new Date(timestamp).toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' });
  };

  // Group by date
  const grouped = entries.reduce<Record<string, HistoryEntry[]>>((acc, entry) => {
    const dateKey = formatDate(entry.visitTime);
    if (!acc[dateKey]) acc[dateKey] = [];
    acc[dateKey].push(entry);
    return acc;
  }, {});

  return (
    <div className="history-page">
      <div className="history-header">
        <h1>History</h1>
        <div className="history-actions">
          <input
            type="text"
            className="history-search"
            value={searchQuery}
            onChange={(e) => handleSearch(e.target.value)}
            placeholder="Search history..."
          />
          <div className="history-clear-group">
            <select className="select" onChange={(e) => { if (e.target.value) handleClearAll(e.target.value); e.target.value = ''; }} defaultValue="">
              <option value="" disabled>Clear history...</option>
              <option value="hour">Last hour</option>
              <option value="day">Last 24 hours</option>
              <option value="week">Last 7 days</option>
              <option value="month">Last 4 weeks</option>
              <option value="all">All time</option>
            </select>
          </div>
          {selectedIds.size > 0 && (
            <button className="btn btn-danger" onClick={handleDeleteSelected}>
              Delete ({selectedIds.size})
            </button>
          )}
        </div>
      </div>

      <div className="history-content">
        {Object.keys(grouped).length === 0 ? (
          <div className="empty-state">
            <svg width="48" height="48" viewBox="0 0 48 48"><circle cx="24" cy="24" r="20" fill="none" stroke="currentColor" strokeWidth="2"/><path d="M24 12v12l8 4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/></svg>
            <p>No history entries found</p>
          </div>
        ) : (
          Object.entries(grouped).map(([date, items]) => (
            <div key={date} className="history-group">
              <h3 className="history-group-date">{date}</h3>
              <div className="history-group-entries">
                {items.map(entry => (
                  <div key={entry.id} className={`history-entry ${selectedIds.has(entry.id) ? 'selected' : ''}`}>
                    <input
                      type="checkbox"
                      checked={selectedIds.has(entry.id)}
                      onChange={() => handleToggleSelect(entry.id)}
                      className="history-entry-checkbox"
                    />
                    <span className="history-entry-time">{formatTime(entry.visitTime)}</span>
                    {entry.favicon && (
                      <img src={entry.favicon} alt="" width={16} height={16} className="history-entry-favicon"
                        onError={(e) => { (e.target as HTMLImageElement).style.display = 'none'; }} />
                    )}
                    <button className="history-entry-link" onClick={() => handleOpenUrl(entry.url)}>
                      <span className="history-entry-title">{entry.title || entry.url}</span>
                      <span className="history-entry-url">{entry.url}</span>
                    </button>
                  </div>
                ))}
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
};
