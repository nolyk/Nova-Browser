import React from 'react';
import { useBrowserStore } from '../../store/browserStore';
import { useSettingsStore } from '../../store/settingsStore';
import { NEW_TAB_URL } from '../../../shared/constants';
import './NavigationButtons.css';

export const NavigationButtons: React.FC = () => {
  const { tabs, activeTabId, createTab } = useBrowserStore();
  const { settings } = useSettingsStore();
  const activeTab = tabs.find(t => t.id === activeTabId);

  const handleBack = () => {
    document.dispatchEvent(new CustomEvent('nova:go-back'));
  };

  const handleForward = () => {
    document.dispatchEvent(new CustomEvent('nova:go-forward'));
  };

  const handleReload = () => {
    if (activeTab?.isLoading) {
      document.dispatchEvent(new CustomEvent('nova:stop'));
    } else {
      document.dispatchEvent(new CustomEvent('nova:reload', { detail: { hard: false } }));
    }
  };

  const handleHome = () => {
    const homeUrl = settings.homePage || NEW_TAB_URL;
    document.dispatchEvent(new CustomEvent('nova:navigate', { detail: { url: homeUrl } }));
  };

  return (
    <div className="nav-buttons">
      <button
        className="icon-btn tooltip"
        onClick={handleBack}
        disabled={!activeTab?.canGoBack}
        data-tooltip="Back (Alt+←)"
        aria-label="Go back"
      >
        <svg width="16" height="16" viewBox="0 0 16 16">
          <path d="M10 3L5 8l5 5" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
        </svg>
      </button>
      <button
        className="icon-btn tooltip"
        onClick={handleForward}
        disabled={!activeTab?.canGoForward}
        data-tooltip="Forward (Alt+→)"
        aria-label="Go forward"
      >
        <svg width="16" height="16" viewBox="0 0 16 16">
          <path d="M6 3l5 5-5 5" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
        </svg>
      </button>
      <button
        className="icon-btn tooltip"
        onClick={handleReload}
        data-tooltip={activeTab?.isLoading ? 'Stop (Esc)' : 'Reload (Ctrl+R)'}
        aria-label={activeTab?.isLoading ? 'Stop loading' : 'Reload'}
      >
        {activeTab?.isLoading ? (
          <svg width="16" height="16" viewBox="0 0 16 16">
            <path d="M4 4l8 8M12 4l-8 8" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
          </svg>
        ) : (
          <svg width="16" height="16" viewBox="0 0 16 16">
            <path d="M13.5 8A5.5 5.5 0 118 2.5M8 2.5V5.5M8 2.5L10.5 2.5" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
          </svg>
        )}
      </button>
      {settings.showHomeButton && (
        <button
          className="icon-btn tooltip"
          onClick={handleHome}
          data-tooltip="Home (Alt+Home)"
          aria-label="Home"
        >
          <svg width="16" height="16" viewBox="0 0 16 16">
            <path d="M2 8l6-6 6 6M4 7v5a1 1 0 001 1h2V10h2v3h2a1 1 0 001-1V7" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
          </svg>
        </button>
      )}
    </div>
  );
};
