import React, { useState, useRef, useEffect } from 'react';
import { useVpnStore, getFlag, ProxyServer } from '../../store/vpnStore';
import './VpnPopup.css';

export const VpnPopup: React.FC = () => {
  const vpn = useVpnStore();
  const [showPopup, setShowPopup] = useState(false);
  const popupRef = useRef<HTMLDivElement>(null);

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

  const handleToggle = async () => {
    if (vpn.status === 'connected' || vpn.status === 'connecting') {
      await vpn.disconnect();
    } else {
      await vpn.connect();
    }
  };

  const handleServerSelect = async (server: ProxyServer) => {
    if (vpn.status === 'connected') {
      await vpn.disconnect();
    }
    await vpn.connect(server);
  };

  const allServers = [...vpn.servers, ...vpn.customServers];

  const statusText = {
    disconnected: 'Disconnected',
    connecting: 'Connecting...',
    connected: 'Connected',
    error: 'Connection Error',
  }[vpn.status];

  const iconColor = {
    disconnected: 'currentColor',
    connecting: 'var(--accent-color)',
    connected: '#34a853',
    error: '#ea4335',
  }[vpn.status];

  return (
    <div className="vpn-toolbar-btn" style={{ position: 'relative' }} ref={popupRef}>
      <button
        className="icon-btn tooltip"
        data-tooltip={vpn.status === 'connected' ? `VPN: ${vpn.activeServer?.name}` : 'VPN'}
        onClick={() => setShowPopup(!showPopup)}
        aria-label="VPN"
      >
        <svg width="16" height="16" viewBox="0 0 16 16">
          <path d="M8 1L2 3.5v4.5c0 3.5 2.5 6 6 7 3.5-1 6-3.5 6-7V3.5L8 1z" fill="none" stroke={iconColor} strokeWidth="1.3" strokeLinejoin="round"/>
          {vpn.status === 'connected' && <circle cx="8" cy="8" r="2" fill="#34a853"/>}
        </svg>
        {vpn.status === 'connected' && <span className="vpn-badge">VPN</span>}
      </button>

      {showPopup && (
        <div className="vpn-popup">
          <div className="vpn-popup-header">
            <div className={`vpn-status-icon vpn-status-icon--${vpn.status}`}>
              <svg viewBox="0 0 24 24"><path d="M12 2L4 6v5c0 5.5 3.4 10.3 8 12 4.6-1.7 8-6.5 8-12V6l-8-4z" fill="none" stroke="currentColor" strokeWidth="1.8"/></svg>
            </div>
            <div className="vpn-info">
              <div className="vpn-status-text">{statusText}</div>
              <div className="vpn-ip-text">
                {vpn.status === 'connected' && vpn.activeServer
                  ? `${getFlag(vpn.activeServer.countryCode)} ${vpn.activeServer.name}`
                  : vpn.errorMessage || 'Select a server to connect'}
              </div>
            </div>
            <button
              className={`vpn-toggle vpn-toggle--${vpn.status === 'connected' ? 'on' : vpn.status === 'connecting' ? 'connecting' : 'off'}`}
              onClick={handleToggle}
            />
          </div>

          {vpn.status === 'connected' && vpn.currentIp && (
            <div className="vpn-data-row">
              <span>IP Address</span>
              <span>{vpn.currentIp}</span>
            </div>
          )}

          <div className="vpn-server-list">
            {allServers.map(server => (
              <button
                key={server.id}
                className={`vpn-server-item ${vpn.activeServer?.id === server.id ? 'vpn-server-item--active' : ''}`}
                onClick={() => handleServerSelect(server)}
              >
                <span className="vpn-server-flag">{getFlag(server.countryCode)}</span>
                <span className="vpn-server-name">{server.name}</span>
                {server.ping && server.ping > 0 && (
                  <span className="vpn-server-ping">{server.ping}ms</span>
                )}
              </button>
            ))}
          </div>

          <div className="vpn-warning">
            ⚠️ Free proxies may not be fully secure. Do not transmit sensitive data through free proxy servers.
          </div>

          <div className="vpn-popup-footer">
            <button className="vpn-footer-link" onClick={() => {
              const { useBrowserStore } = require('../../store/browserStore');
              useBrowserStore.getState().createTab('nova://settings', true);
              setShowPopup(false);
            }}>
              VPN Settings
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
