import React, { useState, useRef, useEffect, useCallback } from 'react';
import { useBrowserStore } from '../../store/browserStore';
import { useSettingsStore } from '../../store/settingsStore';
import { processOmniboxInput, isInternalPage, getSecurityStatus } from '../../utils/url';
import { OmniboxSuggestion } from '../../../shared/types';
import { ZOOM_DEFAULT } from '../../../shared/constants';
import './AddressBar.css';

export const AddressBar: React.FC = () => {
  const {
    tabs, activeTabId, omniboxFocused, omniboxSuggestions,
    setOmniboxFocused, setOmniboxSuggestions,
    showFindBar, setShowFindBar,
  } = useBrowserStore();
  const { settings } = useSettingsStore();

  const activeTab = tabs.find(t => t.id === activeTabId);
  const [inputValue, setInputValue] = useState(activeTab?.url || '');
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [selectedSuggestionIdx, setSelectedSuggestionIdx] = useState(-1);
  const [showQrCode, setShowQrCode] = useState(false);
  const [qrDataUrl, setQrDataUrl] = useState('');
  const [isBookmarked, setIsBookmarked] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const suggestionsRef = useRef<HTMLDivElement>(null);
  const debounceTimer = useRef<NodeJS.Timeout>();

  // Update input when active tab changes
  useEffect(() => {
    if (!omniboxFocused && activeTab) {
      setInputValue(activeTab.url.startsWith('nova://') ? '' : activeTab.url);
    }
  }, [activeTab?.url, activeTab?.id, omniboxFocused]);

  // Focus handling
  useEffect(() => {
    if (omniboxFocused && inputRef.current) {
      inputRef.current.focus();
      inputRef.current.select();
    }
  }, [omniboxFocused]);

  // Check bookmark status
  useEffect(() => {
    if (activeTab?.url && window.electronAPI) {
      window.electronAPI.bookmarksIsBookmarked(activeTab.url).then((result: any) => {
        setIsBookmarked(!!result);
      });
    }
  }, [activeTab?.url]);

  const fetchSuggestions = useCallback(async (query: string) => {
    if (!query || query.length < 2) {
      setOmniboxSuggestions([]);
      setShowSuggestions(false);
      return;
    }
    try {
      if (window.electronAPI) {
        const suggestions = await window.electronAPI.omniboxSuggest(query);
        setOmniboxSuggestions(suggestions || []);
        setShowSuggestions((suggestions || []).length > 0);
      }
    } catch {
      // Ignore suggestion errors
    }
  }, [setOmniboxSuggestions]);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    setInputValue(value);
    setSelectedSuggestionIdx(-1);

    if (debounceTimer.current) clearTimeout(debounceTimer.current);
    debounceTimer.current = setTimeout(() => fetchSuggestions(value), 200);
  };

  const handleNavigate = (url: string) => {
    const processedUrl = processOmniboxInput(url, settings.defaultSearchEngine);
    if (processedUrl && activeTabId) {
      // Update tab URL in store first — this ensures WebViewContainer mounts for external URLs
      useBrowserStore.getState().updateTab(activeTabId, { url: processedUrl, isLoading: true });
      // Then dispatch event for WebViewContainer to handle webview.loadURL
      setTimeout(() => {
        document.dispatchEvent(new CustomEvent('nova:navigate', { detail: { url: processedUrl } }));
      }, 50);
    }
    setShowSuggestions(false);
    setOmniboxFocused(false);
    inputRef.current?.blur();
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    handleNavigate(inputValue);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setSelectedSuggestionIdx(prev => Math.min(prev + 1, omniboxSuggestions.length - 1));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setSelectedSuggestionIdx(prev => Math.max(prev - 1, -1));
    } else if (e.key === 'Enter') {
      if (selectedSuggestionIdx >= 0 && selectedSuggestionIdx < omniboxSuggestions.length) {
        handleNavigate(omniboxSuggestions[selectedSuggestionIdx].url);
      }
    } else if (e.key === 'Escape') {
      setShowSuggestions(false);
      setOmniboxFocused(false);
      inputRef.current?.blur();
    }
  };

  const handleFocus = () => {
    setOmniboxFocused(true);
    inputRef.current?.select();
  };

  const handleBlur = () => {
    setTimeout(() => {
      setShowSuggestions(false);
      setOmniboxFocused(false);
    }, 200);
  };

  const handleSuggestionClick = (suggestion: OmniboxSuggestion) => {
    handleNavigate(suggestion.url);
  };

  const handleCopyUrl = () => {
    if (activeTab?.url) {
      navigator.clipboard.writeText(activeTab.url);
    }
  };

  const handleToggleBookmark = async () => {
    if (!activeTab || !window.electronAPI) return;
    if (isBookmarked) {
      const bookmark = await window.electronAPI.bookmarksIsBookmarked(activeTab.url);
      if (bookmark) {
        await window.electronAPI.bookmarksDelete(bookmark.id);
        setIsBookmarked(false);
      }
    } else {
      await window.electronAPI.bookmarksAdd(activeTab.title, activeTab.url, null, activeTab.favicon);
      setIsBookmarked(true);
    }
  };

  const handleQrCode = async () => {
    if (!activeTab?.url || !window.electronAPI) return;
    const dataUrl = await window.electronAPI.qrGenerate(activeTab.url);
    if (dataUrl) {
      setQrDataUrl(dataUrl);
      setShowQrCode(true);
    }
  };

  const handleShare = async () => {
    if (activeTab?.url) {
      try {
        await navigator.clipboard.writeText(activeTab.url);
      } catch {}
    }
  };

  const securityStatus = activeTab ? getSecurityStatus(activeTab.url) : 'internal';
  const zoomLevel = activeTab?.zoomLevel || ZOOM_DEFAULT;
  const showZoomIndicator = zoomLevel !== ZOOM_DEFAULT;

  return (
    <div className="addressbar">
      <form className="addressbar-form" onSubmit={handleSubmit}>
        <div className={`addressbar-input-wrapper ${omniboxFocused ? 'focused' : ''}`}>
          {/* Security indicator */}
          <button
            className="addressbar-security"
            type="button"
            title={securityStatus === 'secure' ? 'Connection is secure' : securityStatus === 'insecure' ? 'Connection is not secure' : 'Internal page'}
            aria-label="Security status"
          >
            {securityStatus === 'secure' && (
              <svg width="14" height="14" viewBox="0 0 16 16" className="security-secure">
                <path d="M8 1L3 3v4c0 3.5 2.1 6.8 5 8 2.9-1.2 5-4.5 5-8V3L8 1z" fill="none" stroke="#34a853" strokeWidth="1.5"/>
                <path d="M6 8l1.5 1.5L10 6" fill="none" stroke="#34a853" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
              </svg>
            )}
            {securityStatus === 'insecure' && (
              <svg width="14" height="14" viewBox="0 0 16 16" className="security-insecure">
                <path d="M8 1L3 3v4c0 3.5 2.1 6.8 5 8 2.9-1.2 5-4.5 5-8V3L8 1z" fill="none" stroke="#ea4335" strokeWidth="1.5"/>
                <path d="M8 5v3M8 10v1" stroke="#ea4335" strokeWidth="1.5" strokeLinecap="round"/>
              </svg>
            )}
            {(securityStatus === 'internal' || securityStatus === 'warning') && (
              <svg width="14" height="14" viewBox="0 0 16 16" className="security-internal">
                <circle cx="8" cy="8" r="6" fill="none" stroke="var(--text-tertiary)" strokeWidth="1.5"/>
                <path d="M8 5v3M8 10v1" stroke="var(--text-tertiary)" strokeWidth="1.5" strokeLinecap="round"/>
              </svg>
            )}
          </button>

          <input
            ref={inputRef}
            className="addressbar-input"
            type="text"
            value={inputValue}
            onChange={handleInputChange}
            onFocus={handleFocus}
            onBlur={handleBlur}
            onKeyDown={handleKeyDown}
            placeholder="Search or enter URL"
            spellCheck={false}
            autoComplete="off"
            aria-label="Address bar"
            aria-expanded={showSuggestions}
            role="combobox"
          />

          {/* Right-side action buttons */}
          <div className="addressbar-actions">
            {showZoomIndicator && (
              <button
                className="addressbar-action-btn"
                type="button"
                onClick={() => { if (activeTabId) useBrowserStore.getState().resetZoom(activeTabId); }}
                title={`Zoom: ${zoomLevel}%`}
              >
                <span className="zoom-indicator">{zoomLevel}%</span>
              </button>
            )}
            <button
              className={`addressbar-action-btn ${isBookmarked ? 'bookmarked' : ''}`}
              type="button"
              onClick={handleToggleBookmark}
              title={isBookmarked ? 'Remove bookmark' : 'Bookmark this page (Ctrl+D)'}
              aria-label="Bookmark"
            >
              <svg width="14" height="14" viewBox="0 0 16 16">
                {isBookmarked ? (
                  <path d="M4 2h8a1 1 0 011 1v11l-5-3-5 3V3a1 1 0 011-1z" fill="var(--accent-color)" stroke="var(--accent-color)" strokeWidth="1.5"/>
                ) : (
                  <path d="M4 2h8a1 1 0 011 1v11l-5-3-5 3V3a1 1 0 011-1z" fill="none" stroke="currentColor" strokeWidth="1.5"/>
                )}
              </svg>
            </button>
          </div>
        </div>

        {/* Omnibox toolbar buttons */}
        <div className="addressbar-toolbar-actions">
          <button className="icon-btn tooltip" type="button" onClick={handleCopyUrl} data-tooltip="Copy URL" aria-label="Copy URL">
            <svg width="14" height="14" viewBox="0 0 16 16"><rect x="5" y="5" width="8" height="8" rx="1" fill="none" stroke="currentColor" strokeWidth="1.5"/><path d="M3 11V3a1 1 0 011-1h8" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/></svg>
          </button>
          <button className="icon-btn tooltip" type="button" onClick={handleShare} data-tooltip="Share" aria-label="Share">
            <svg width="14" height="14" viewBox="0 0 16 16"><circle cx="12" cy="4" r="2" fill="none" stroke="currentColor" strokeWidth="1.5"/><circle cx="4" cy="8" r="2" fill="none" stroke="currentColor" strokeWidth="1.5"/><circle cx="12" cy="12" r="2" fill="none" stroke="currentColor" strokeWidth="1.5"/><path d="M6 7l4-2M6 9l4 2" stroke="currentColor" strokeWidth="1.5"/></svg>
          </button>
          <button className="icon-btn tooltip" type="button" onClick={handleQrCode} data-tooltip="QR Code" aria-label="Generate QR Code">
            <svg width="14" height="14" viewBox="0 0 16 16"><rect x="1" y="1" width="6" height="6" rx="1" fill="none" stroke="currentColor" strokeWidth="1.3"/><rect x="9" y="1" width="6" height="6" rx="1" fill="none" stroke="currentColor" strokeWidth="1.3"/><rect x="1" y="9" width="6" height="6" rx="1" fill="none" stroke="currentColor" strokeWidth="1.3"/><rect x="3" y="3" width="2" height="2" fill="currentColor"/><rect x="11" y="3" width="2" height="2" fill="currentColor"/><rect x="3" y="11" width="2" height="2" fill="currentColor"/><rect x="10" y="10" width="2" height="2" fill="currentColor"/><rect x="13" y="13" width="2" height="2" fill="currentColor"/><rect x="10" y="13" width="2" height="2" fill="currentColor"/><rect x="13" y="10" width="2" height="2" fill="currentColor"/></svg>
          </button>
        </div>
      </form>

      {/* Suggestions dropdown */}
      {showSuggestions && omniboxSuggestions.length > 0 && (
        <div className="addressbar-suggestions dropdown" ref={suggestionsRef}>
          {omniboxSuggestions.map((suggestion, idx) => (
            <button
              key={idx}
              className={`dropdown-item suggestion-item ${idx === selectedSuggestionIdx ? 'selected' : ''}`}
              onClick={() => handleSuggestionClick(suggestion)}
              onMouseEnter={() => setSelectedSuggestionIdx(idx)}
            >
              <span className="suggestion-icon">
                {suggestion.type === 'history' && (
                  <svg width="14" height="14" viewBox="0 0 16 16"><circle cx="8" cy="8" r="6" fill="none" stroke="currentColor" strokeWidth="1.3"/><path d="M8 4v4l3 2" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round"/></svg>
                )}
                {suggestion.type === 'bookmark' && (
                  <svg width="14" height="14" viewBox="0 0 16 16"><path d="M4 2h8a1 1 0 011 1v11l-5-3-5 3V3a1 1 0 011-1z" fill="none" stroke="currentColor" strokeWidth="1.3"/></svg>
                )}
                {suggestion.type === 'search' && (
                  <svg width="14" height="14" viewBox="0 0 16 16"><circle cx="7" cy="7" r="4" fill="none" stroke="currentColor" strokeWidth="1.3"/><path d="M10 10l4 4" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round"/></svg>
                )}
                {suggestion.type === 'url' && (
                  <svg width="14" height="14" viewBox="0 0 16 16"><circle cx="8" cy="8" r="6" fill="none" stroke="currentColor" strokeWidth="1.3"/><path d="M2 8h12M8 2a10 10 0 010 12M8 2a10 10 0 000 12" fill="none" stroke="currentColor" strokeWidth="1.3"/></svg>
                )}
              </span>
              <div className="suggestion-text">
                <span className="suggestion-title">{suggestion.title || suggestion.url}</span>
                {suggestion.title && <span className="suggestion-url">{suggestion.url}</span>}
              </div>
            </button>
          ))}
        </div>
      )}

      {/* QR Code dialog */}
      {showQrCode && (
        <div className="dialog-overlay" onClick={() => setShowQrCode(false)}>
          <div className="dialog" onClick={e => e.stopPropagation()} style={{ minWidth: 300 }}>
            <div className="dialog-header">
              <h2>QR Code</h2>
              <button className="icon-btn" onClick={() => setShowQrCode(false)} aria-label="Close">
                <svg width="14" height="14" viewBox="0 0 14 14"><path d="M2 2l10 10M12 2L2 12" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/></svg>
              </button>
            </div>
            <div className="dialog-body" style={{ textAlign: 'center' }}>
              {qrDataUrl && <img src={qrDataUrl} alt="QR Code" style={{ width: 200, height: 200 }} />}
              <p style={{ marginTop: 8, fontSize: 'var(--font-size-sm)', color: 'var(--text-secondary)', wordBreak: 'break-all' }}>
                {activeTab?.url}
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
