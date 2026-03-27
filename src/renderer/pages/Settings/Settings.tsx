import React, { useState, useEffect } from 'react';
import { useSettingsStore } from '../../store/settingsStore';
import { BrowserSettings, SearchEngine } from '../../../shared/types';
import { SEARCH_ENGINES, SUPPORTED_LANGUAGES, ZOOM_LEVELS } from '../../../shared/constants';
import './Settings.css';

type SettingsCategory = 'appearance' | 'search' | 'privacy' | 'downloads' | 'system' | 'languages' | 'about';

export const Settings: React.FC = () => {
  const { settings, updateSettings, resetSettings } = useSettingsStore();
  const [activeCategory, setActiveCategory] = useState<SettingsCategory>('appearance');
  const [searchQuery, setSearchQuery] = useState('');
  const [versionInfo, setVersionInfo] = useState<any>(null);

  useEffect(() => {
    if (window.electronAPI) {
      window.electronAPI.systemGetVersion().then((info: any) => setVersionInfo(info));
    }
  }, []);

  const categories: { key: SettingsCategory; label: string; icon: JSX.Element }[] = [
    { key: 'appearance', label: 'Appearance', icon: <svg width="16" height="16" viewBox="0 0 16 16"><circle cx="8" cy="8" r="6" fill="none" stroke="currentColor" strokeWidth="1.5"/><path d="M8 2v12M2 8h12" stroke="currentColor" strokeWidth="1" opacity="0.3"/></svg> },
    { key: 'search', label: 'Search Engine', icon: <svg width="16" height="16" viewBox="0 0 16 16"><circle cx="7" cy="7" r="4" fill="none" stroke="currentColor" strokeWidth="1.5"/><path d="M10 10l4 4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/></svg> },
    { key: 'privacy', label: 'Privacy & Security', icon: <svg width="16" height="16" viewBox="0 0 16 16"><path d="M8 1L3 3v4c0 3.5 2.1 6.8 5 8 2.9-1.2 5-4.5 5-8V3L8 1z" fill="none" stroke="currentColor" strokeWidth="1.5"/></svg> },
    { key: 'downloads', label: 'Downloads', icon: <svg width="16" height="16" viewBox="0 0 16 16"><path d="M8 2v8M5 7l3 3 3-3M3 12h10" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/></svg> },
    { key: 'system', label: 'System', icon: <svg width="16" height="16" viewBox="0 0 16 16"><circle cx="8" cy="8" r="2" fill="none" stroke="currentColor" strokeWidth="1.5"/><path d="M8 1v2M8 13v2M1 8h2M13 8h2M3 3l1.5 1.5M11.5 11.5L13 13M13 3l-1.5 1.5M4.5 11.5L3 13" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/></svg> },
    { key: 'languages', label: 'Languages', icon: <svg width="16" height="16" viewBox="0 0 16 16"><circle cx="8" cy="8" r="6" fill="none" stroke="currentColor" strokeWidth="1.5"/><path d="M2 8h12M8 2c-2 2-2 10 0 12M8 2c2 2 2 10 0 12" fill="none" stroke="currentColor" strokeWidth="1.2"/></svg> },
    { key: 'about', label: 'About', icon: <svg width="16" height="16" viewBox="0 0 16 16"><circle cx="8" cy="8" r="6" fill="none" stroke="currentColor" strokeWidth="1.5"/><path d="M8 5v1M8 8v3" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/></svg> },
  ];

  const handleUpdate = (key: keyof BrowserSettings, value: any) => {
    updateSettings({ [key]: value });
  };

  const handleSelectFolder = async () => {
    if (window.electronAPI) {
      const folder = await window.electronAPI.systemSelectFolder();
      if (folder) handleUpdate('defaultDownloadPath', folder);
    }
  };

  const renderToggle = (key: keyof BrowserSettings, label: string, description?: string) => (
    <div className="settings-item">
      <div className="settings-item-info">
        <span className="settings-item-label">{label}</span>
        {description && <span className="settings-item-desc">{description}</span>}
      </div>
      <label className="toggle">
        <input type="checkbox" checked={!!(settings as any)[key]} onChange={(e) => handleUpdate(key, e.target.checked)} />
        <span className="toggle-slider" />
      </label>
    </div>
  );

  const renderCategory = () => {
    switch (activeCategory) {
      case 'appearance':
        return (
          <div className="settings-section">
            <h2>Appearance</h2>
            <div className="settings-group">
              <div className="settings-item">
                <div className="settings-item-info"><span className="settings-item-label">Theme</span></div>
                <select className="select" value={settings.theme} onChange={(e) => handleUpdate('theme', e.target.value)}>
                  <option value="light">Light</option>
                  <option value="dark">Dark</option>
                  <option value="system">System</option>
                </select>
              </div>
              <div className="settings-item">
                <div className="settings-item-info"><span className="settings-item-label">Accent Color</span></div>
                <div className="color-picker-wrapper">
                  <input type="color" value={settings.accentColor} onChange={(e) => handleUpdate('accentColor', e.target.value)} />
                  <span style={{ fontSize: 'var(--font-size-sm)', color: 'var(--text-secondary)' }}>{settings.accentColor}</span>
                </div>
              </div>
              <div className="settings-item">
                <div className="settings-item-info"><span className="settings-item-label">Font Size</span></div>
                <select className="select" value={settings.fontSize} onChange={(e) => handleUpdate('fontSize', e.target.value)}>
                  <option value="very-small">Very Small</option>
                  <option value="small">Small</option>
                  <option value="medium">Medium</option>
                  <option value="large">Large</option>
                  <option value="very-large">Very Large</option>
                </select>
              </div>
              <div className="settings-item">
                <div className="settings-item-info"><span className="settings-item-label">Default Zoom</span></div>
                <select className="select" value={settings.defaultZoom} onChange={(e) => handleUpdate('defaultZoom', Number(e.target.value))}>
                  {ZOOM_LEVELS.map(z => <option key={z} value={z}>{z}%</option>)}
                </select>
              </div>
              {renderToggle('showBookmarksBar', 'Show Bookmarks Bar')}
              {renderToggle('showHomeButton', 'Show Home Button')}
              {renderToggle('showStatusBar', 'Show Status Bar')}
              <div className="settings-item">
                <div className="settings-item-info"><span className="settings-item-label">Density Mode</span></div>
                <select className="select" value={settings.densityMode} onChange={(e) => handleUpdate('densityMode', e.target.value)}>
                  <option value="normal">Normal</option>
                  <option value="compact">Compact</option>
                </select>
              </div>
              <div className="settings-item" style={{ flexDirection: 'column', alignItems: 'flex-start' }}>
                <span className="settings-item-label">Custom CSS</span>
                <textarea
                  className="settings-textarea"
                  value={settings.customCss}
                  onChange={(e) => handleUpdate('customCss', e.target.value)}
                  placeholder="/* Custom CSS rules */"
                  rows={4}
                />
              </div>
            </div>
          </div>
        );

      case 'search':
        return (
          <div className="settings-section">
            <h2>Search Engine</h2>
            <div className="settings-group">
              <div className="settings-item">
                <div className="settings-item-info"><span className="settings-item-label">Default Search Engine</span></div>
                <select className="select" value={settings.defaultSearchEngine} onChange={(e) => handleUpdate('defaultSearchEngine', e.target.value as SearchEngine)}>
                  {Object.entries(SEARCH_ENGINES).map(([key, config]) => (
                    <option key={key} value={key}>{config.name}</option>
                  ))}
                </select>
              </div>
              <div className="settings-info-box">
                <p>You can also search using keywords. Type a keyword followed by your search term:</p>
                {Object.entries(SEARCH_ENGINES).map(([key, config]) => (
                  <div key={key} className="settings-search-engine-item">
                    <strong>{config.keyword}</strong> — {config.name}
                  </div>
                ))}
              </div>
            </div>
          </div>
        );

      case 'privacy':
        return (
          <div className="settings-section">
            <h2>Privacy & Security</h2>
            <div className="settings-group">
              {renderToggle('blockThirdPartyCookies', 'Block Third-Party Cookies', 'Prevents sites from tracking you across websites')}
              {renderToggle('doNotTrack', 'Send "Do Not Track" Request', 'Sends a request to websites not to track your browsing')}
              {renderToggle('httpsOnlyMode', 'HTTPS-Only Mode', 'Automatically upgrade connections to HTTPS')}
              {renderToggle('adBlockerEnabled', 'Built-in Ad Blocker', 'Block ads and trackers for a cleaner browsing experience')}
              {renderToggle('popupBlockerEnabled', 'Pop-up Blocker', 'Block unwanted pop-up windows')}
              {renderToggle('safeBrowsingEnabled', 'Safe Browsing', 'Warn about dangerous sites and downloads')}
              <div className="settings-item">
                <button className="btn btn-secondary" onClick={() => document.dispatchEvent(new CustomEvent('nova:clear-data'))}>
                  Clear Browsing Data...
                </button>
              </div>
            </div>
          </div>
        );

      case 'downloads':
        return (
          <div className="settings-section">
            <h2>Downloads</h2>
            <div className="settings-group">
              <div className="settings-item">
                <div className="settings-item-info">
                  <span className="settings-item-label">Download Location</span>
                  <span className="settings-item-desc">{settings.defaultDownloadPath || 'Default downloads folder'}</span>
                </div>
                <button className="btn btn-secondary" onClick={handleSelectFolder}>Change</button>
              </div>
              {renderToggle('askBeforeDownloading', 'Ask where to save each file before downloading')}
            </div>
          </div>
        );

      case 'system':
        return (
          <div className="settings-section">
            <h2>System</h2>
            <div className="settings-group">
              {renderToggle('hardwareAcceleration', 'Hardware Acceleration', 'Use GPU for better performance (requires restart)')}
              <div className="settings-item">
                <div className="settings-item-info"><span className="settings-item-label">On Startup</span></div>
                <select className="select" value={settings.startupBehavior} onChange={(e) => handleUpdate('startupBehavior', e.target.value)}>
                  <option value="new-tab">Open new tab page</option>
                  <option value="restore-session">Continue where you left off</option>
                  <option value="specific-pages">Open specific pages</option>
                </select>
              </div>
              <div className="settings-item">
                <div className="settings-item-info"><span className="settings-item-label">Proxy</span></div>
                <select className="select" value={settings.proxySettings.mode} onChange={(e) => handleUpdate('proxySettings', { ...settings.proxySettings, mode: e.target.value })}>
                  <option value="system">Use system settings</option>
                  <option value="direct">No proxy</option>
                  <option value="manual">Manual configuration</option>
                </select>
              </div>
              <div className="settings-item">
                <button className="btn btn-danger" onClick={() => { if (confirm('Reset all settings to defaults?')) resetSettings(); }}>
                  Reset All Settings
                </button>
              </div>
            </div>
          </div>
        );

      case 'languages':
        return (
          <div className="settings-section">
            <h2>Languages</h2>
            <div className="settings-group">
              <div className="settings-item">
                <div className="settings-item-info"><span className="settings-item-label">UI Language</span></div>
                <select className="select" value={settings.language} onChange={(e) => handleUpdate('language', e.target.value)}>
                  {SUPPORTED_LANGUAGES.map(lang => (
                    <option key={lang.code} value={lang.code}>{lang.name}</option>
                  ))}
                </select>
              </div>
            </div>
          </div>
        );

      case 'about':
        return (
          <div className="settings-section">
            <h2>About NovaBrowser</h2>
            <div className="settings-about">
              <div className="settings-about-logo">
                <svg width="64" height="64" viewBox="0 0 64 64">
                  <circle cx="32" cy="32" r="28" fill="var(--accent-color)" opacity="0.15"/>
                  <circle cx="32" cy="32" r="20" fill="var(--accent-color)" opacity="0.25"/>
                  <circle cx="32" cy="32" r="12" fill="var(--accent-color)"/>
                  <text x="32" y="37" textAnchor="middle" fill="white" fontSize="14" fontWeight="bold">N</text>
                </svg>
              </div>
              <h3>NovaBrowser</h3>
              <p>Version {versionInfo?.appVersion || '1.0.0'}</p>
              <div className="settings-about-info">
                <div><strong>Electron:</strong> {versionInfo?.electronVersion || 'N/A'}</div>
                <div><strong>Chromium:</strong> {versionInfo?.chromeVersion || 'N/A'}</div>
                <div><strong>Node.js:</strong> {versionInfo?.nodeVersion || 'N/A'}</div>
                <div><strong>V8:</strong> {versionInfo?.v8Version || 'N/A'}</div>
                <div><strong>OS:</strong> {versionInfo?.osVersion || 'N/A'}</div>
                <div><strong>Dev:</strong> <a href="https://t.me/nolyktg" target='_blank' style={{textDecoration: "none"}}><b>nolyk</b></a></div>
              </div>
              <button className="btn btn-secondary" onClick={() => { if (window.electronAPI) window.electronAPI.systemCheckUpdate(); }}>
                Check for Updates
              </button>
            </div>
          </div>
        );
    }
  };

  return (
    <div className="settings-page">
      <div className="settings-sidebar">
        <div className="settings-search">
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search settings"
            className="settings-search-input"
          />
        </div>
        <nav className="settings-nav">
          {categories.map(cat => (
            <button
              key={cat.key}
              className={`settings-nav-item ${activeCategory === cat.key ? 'active' : ''}`}
              onClick={() => setActiveCategory(cat.key)}
            >
              {cat.icon}
              <span>{cat.label}</span>
            </button>
          ))}
        </nav>
      </div>
      <div className="settings-content">
        {renderCategory()}
      </div>
    </div>
  );
};
