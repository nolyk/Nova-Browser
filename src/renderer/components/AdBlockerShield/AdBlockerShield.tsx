import React, { useState, useEffect, useRef } from 'react';
import { useAdBlockerStore } from '../../store/adBlockerStore';
import { useBrowserStore } from '../../store/browserStore';
import { isInternalPage } from '../../utils/url';
import './AdBlockerShield.css';

export const AdBlockerShield: React.FC = () => {
  const adBlocker = useAdBlockerStore();
  const activeTab = useBrowserStore(s => s.tabs.find(t => t.id === s.activeTabId));
  const [showPopup, setShowPopup] = useState(false);
  const [pageStats, setPageStats] = useState({ ads: 0, trackers: 0 });
  const [siteWhitelisted, setSiteWhitelisted] = useState(false);
  const popupRef = useRef<HTMLDivElement>(null);

  const hostname = (() => {
    try {
      if (activeTab && !isInternalPage(activeTab.url)) return new URL(activeTab.url).hostname;
    } catch {}
    return '';
  })();

  useEffect(() => {
    if (!adBlocker.isLoaded) adBlocker.loadState();
  }, []);

  useEffect(() => {
    if (hostname && showPopup) {
      adBlocker.getPageStats(hostname).then(setPageStats);
      adBlocker.isHostnameWhitelisted(hostname).then(setSiteWhitelisted);
    }
  }, [hostname, showPopup]);

  useEffect(() => {
    if (!showPopup) return;
    const handler = (e: MouseEvent) => {
      if (popupRef.current && !popupRef.current.contains(e.target as Node)) {
        setShowPopup(false);
      }
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, [showPopup]);

  const totalBlocked = pageStats.ads + pageStats.trackers;
  const isOn = adBlocker.enabled && !siteWhitelisted;

  const toggleSite = async () => {
    if (siteWhitelisted) {
      await adBlocker.removeFromWhitelist(hostname);
      setSiteWhitelisted(false);
    } else {
      await adBlocker.addToWhitelist(hostname);
      setSiteWhitelisted(true);
    }
  };

  const formatBytes = (bytes: number) => {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1048576) return `${(bytes / 1024).toFixed(1)} KB`;
    if (bytes < 1073741824) return `${(bytes / 1048576).toFixed(1)} MB`;
    return `${(bytes / 1073741824).toFixed(1)} GB`;
  };

  return (
    <div className="shield-btn" style={{ position: 'relative' }} ref={popupRef}>
      <button
        className="icon-btn tooltip"
        data-tooltip={adBlocker.enabled ? 'Ad blocker on' : 'Ad blocker off'}
        onClick={() => setShowPopup(!showPopup)}
        aria-label="Ad blocker"
      >
        <svg width="16" height="16" viewBox="0 0 16 16">
          <path
            d="M8 1L2 3.5v4.5c0 3.5 2.5 6 6 7 3.5-1 6-3.5 6-7V3.5L8 1z"
            fill="none"
            stroke={isOn ? '#34a853' : 'currentColor'}
            strokeWidth="1.3"
            strokeLinejoin="round"
          />
          {isOn && <path d="M5.5 8l2 2L11 6" stroke="#34a853" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" fill="none"/>}
          {!isOn && <path d="M5.5 5.5l5 5M10.5 5.5l-5 5" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" fill="none"/>}
        </svg>
        {totalBlocked > 0 && adBlocker.enabled && (
          <span className="shield-badge">{totalBlocked > 99 ? '99+' : totalBlocked}</span>
        )}
      </button>

      {showPopup && (
        <div className="shield-popup">
          <div className="shield-popup-header">
            <div className={`shield-popup-icon ${isOn ? 'shield-popup-icon--on' : 'shield-popup-icon--off'}`}>
              <svg viewBox="0 0 20 20">
                <path d="M10 1L3 4.5v5.5c0 4.4 3 7.5 7 8.5 4-1 7-4.1 7-8.5V4.5L10 1z" fill="none" stroke="currentColor" strokeWidth="1.5"/>
              </svg>
            </div>
            <div className="shield-popup-info">
              <div className="shield-popup-title">{isOn ? 'Protection active' : 'Protection off'}</div>
              <div className="shield-popup-subtitle">{hostname || 'Internal page'}</div>
            </div>
            {hostname && (
              <button
                className={`shield-toggle ${isOn ? 'shield-toggle--on' : 'shield-toggle--off'}`}
                onClick={toggleSite}
                title={isOn ? 'Disable for this site' : 'Enable for this site'}
              />
            )}
          </div>

          <div className="shield-popup-stats">
            <div className="shield-stat">
              <div className="shield-stat-value">{pageStats.ads}</div>
              <div className="shield-stat-label">Ads blocked</div>
            </div>
            <div className="shield-stat">
              <div className="shield-stat-value">{pageStats.trackers}</div>
              <div className="shield-stat-label">Trackers blocked</div>
            </div>
            <div className="shield-stat">
              <div className="shield-stat-value">{adBlocker.stats.totalAdsBlocked + adBlocker.stats.totalTrackersBlocked}</div>
              <div className="shield-stat-label">Total blocked</div>
            </div>
            <div className="shield-stat">
              <div className="shield-stat-value">{formatBytes(adBlocker.stats.bandwidthSaved)}</div>
              <div className="shield-stat-label">Bandwidth saved</div>
            </div>
          </div>

          <div className="shield-popup-footer">
            <button className="shield-popup-link" onClick={() => {
              useBrowserStore.getState().createTab('nova://settings', true);
              setShowPopup(false);
            }}>
              Ad blocker settings
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
