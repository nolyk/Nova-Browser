import React, { useState, useEffect } from 'react';
import { useBrowserStore } from '../../store/browserStore';
import { useSettingsStore } from '../../store/settingsStore';
import { processOmniboxInput } from '../../utils/url';
import { FrequentSite, Bookmark } from '../../../shared/types';
import './NewTab.css';

export const NewTab: React.FC = () => {
  const { createTab } = useBrowserStore();
  const { settings } = useSettingsStore();
  const [searchQuery, setSearchQuery] = useState('');
  const [frequentSites, setFrequentSites] = useState<FrequentSite[]>([]);
  const [recentBookmarks, setRecentBookmarks] = useState<Bookmark[]>([]);
  const [greeting, setGreeting] = useState('');

  useEffect(() => {
    loadData();
    updateGreeting();
  }, []);

  const loadData = async () => {
    if (window.electronAPI) {
      try {
        const sites = await window.electronAPI.frequentSitesGet(8);
        setFrequentSites(sites || []);
        const bookmarks = await window.electronAPI.bookmarksGetBarItems();
        setRecentBookmarks((bookmarks || []).slice(0, 6));
      } catch {}
    }
  };

  const updateGreeting = () => {
    const hour = new Date().getHours();
    if (hour < 12) setGreeting('Good morning');
    else if (hour < 18) setGreeting('Good afternoon');
    else setGreeting('Good evening');
  };

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      const url = processOmniboxInput(searchQuery, settings.defaultSearchEngine);
      document.dispatchEvent(new CustomEvent('nova:navigate', { detail: { url } }));
    }
  };

  const handleSiteClick = (url: string) => {
    document.dispatchEvent(new CustomEvent('nova:navigate', { detail: { url } }));
  };

  const getFaviconForSite = (url: string): string => {
    try {
      const u = new URL(url);
      return `https://www.google.com/s2/favicons?domain=${u.hostname}&sz=64`;
    } catch {
      return '';
    }
  };

  return (
    <div className="newtab-page" style={settings.newTabWallpaper ? { backgroundImage: `url(${settings.newTabWallpaper})`, backgroundSize: 'cover' } : {}}>
      <div className="newtab-content">
        <h1 className="newtab-greeting">{greeting}</h1>

        <form className="newtab-search" onSubmit={handleSearch}>
          <div className="newtab-search-wrapper">
            <svg className="newtab-search-icon" width="20" height="20" viewBox="0 0 20 20">
              <circle cx="9" cy="9" r="6" fill="none" stroke="currentColor" strokeWidth="1.5"/>
              <path d="M13.5 13.5L17 17" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
            </svg>
            <input
              className="newtab-search-input"
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={`Search with ${settings.defaultSearchEngine.charAt(0).toUpperCase() + settings.defaultSearchEngine.slice(1)} or enter URL`}
              autoFocus
              aria-label="Search"
            />
          </div>
        </form>

        {frequentSites.length > 0 && (
          <section className="newtab-section">
            <h2 className="newtab-section-title">Frequently Visited</h2>
            <div className="newtab-sites-grid">
              {frequentSites.map((site, idx) => (
                <button
                  key={idx}
                  className="newtab-site-card"
                  onClick={() => handleSiteClick(site.url)}
                  title={site.url}
                >
                  <div className="newtab-site-icon">
                    <img
                      src={site.favicon || getFaviconForSite(site.url)}
                      alt=""
                      width={32}
                      height={32}
                      onError={(e) => {
                        (e.target as HTMLImageElement).style.display = 'none';
                      }}
                    />
                  </div>
                  <span className="newtab-site-title">{site.title || new URL(site.url).hostname}</span>
                </button>
              ))}
            </div>
          </section>
        )}

        {recentBookmarks.length > 0 && (
          <section className="newtab-section">
            <h2 className="newtab-section-title">Recent Bookmarks</h2>
            <div className="newtab-bookmarks-list">
              {recentBookmarks.filter(b => !b.isFolder).map((bookmark, idx) => (
                <button
                  key={idx}
                  className="newtab-bookmark-item"
                  onClick={() => handleSiteClick(bookmark.url)}
                  title={bookmark.url}
                >
                  <img
                    src={bookmark.favicon || getFaviconForSite(bookmark.url)}
                    alt=""
                    width={16}
                    height={16}
                    onError={(e) => { (e.target as HTMLImageElement).style.display = 'none'; }}
                  />
                  <span>{bookmark.title}</span>
                </button>
              ))}
            </div>
          </section>
        )}
      </div>
    </div>
  );
};
