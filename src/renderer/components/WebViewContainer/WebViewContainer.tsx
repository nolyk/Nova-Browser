import React, { useRef, useEffect, useCallback } from 'react';
import { useBrowserStore } from '../../store/browserStore';
import { useSettingsStore } from '../../store/settingsStore';
import { isInternalPage, getInternalPageType, getFaviconUrl, getSecurityStatus } from '../../utils/url';
import { IPC, NEW_TAB_URL } from '../../../shared/constants';
import './WebViewContainer.css';

export const WebViewContainer: React.FC = () => {
  const {
    tabs, activeTabId, updateTab, setHoveredLink,
    showFindBar, findText, findMatchCase, setFindResult,
  } = useBrowserStore();
  const { settings } = useSettingsStore();
  const webviewRefs = useRef<Map<string, Electron.WebviewTag>>(new Map());
  const readyWebviews = useRef<Set<string>>(new Set());

  // Safe helper: only call webview methods if dom-ready has fired
  const getReadyWebview = useCallback((tabId: string): Electron.WebviewTag | null => {
    if (!readyWebviews.current.has(tabId)) return null;
    return webviewRefs.current.get(tabId) || null;
  }, []);

  const activeTab = tabs.find(t => t.id === activeTabId);

  // Setup webview event listeners
  const setupWebview = useCallback((webview: Electron.WebviewTag, tabId: string) => {
    if (!webview) return;

    const onDidStartLoading = () => {
      updateTab(tabId, { isLoading: true });
    };

    const onDidStopLoading = () => {
      updateTab(tabId, { isLoading: false });
    };

    const onDidFinishLoad = () => {
      updateTab(tabId, { isLoading: false, isCrashed: false });
    };

    const onPageTitleUpdated = (e: any) => {
      updateTab(tabId, { title: e.title });
      // Add to history
      const url = webview.getURL();
      if (url && !isInternalPage(url) && window.electronAPI) {
        window.electronAPI.historyAdd(url, e.title, getFaviconUrl(url));
      }
    };

    const onPageFaviconUpdated = (e: any) => {
      if (e.favicons && e.favicons.length > 0) {
        updateTab(tabId, { favicon: e.favicons[0] });
      }
    };

    const onDidNavigate = (e: any) => {
      updateTab(tabId, {
        url: e.url,
        canGoBack: webview.canGoBack(),
        canGoForward: webview.canGoForward(),
        securityStatus: getSecurityStatus(e.url),
      });
    };

    const onDidNavigateInPage = (e: any) => {
      if (e.isMainFrame) {
        updateTab(tabId, {
          url: e.url,
          canGoBack: webview.canGoBack(),
          canGoForward: webview.canGoForward(),
        });
      }
    };

    const onNewWindow = (e: any) => {
      e.preventDefault();
      useBrowserStore.getState().createTab(e.url, true);
    };

    const onCrashed = () => {
      updateTab(tabId, { isCrashed: true, isLoading: false });
    };

    const onMediaStartedPlaying = () => {
      updateTab(tabId, { isAudible: true });
    };

    const onMediaPaused = () => {
      updateTab(tabId, { isAudible: false });
    };

    const onUpdateTargetUrl = (e: any) => {
      setHoveredLink(e.url || '');
    };

    const onFoundInPage = (e: any) => {
      if (e.result) {
        setFindResult({
          activeMatchOrdinal: e.result.activeMatchOrdinal,
          matches: e.result.matches,
          finalUpdate: e.result.finalUpdate,
        });
      }
    };

    webview.addEventListener('did-start-loading', onDidStartLoading);
    webview.addEventListener('did-stop-loading', onDidStopLoading);
    webview.addEventListener('did-finish-load', onDidFinishLoad);
    webview.addEventListener('page-title-updated', onPageTitleUpdated);
    webview.addEventListener('page-favicon-updated', onPageFaviconUpdated);
    webview.addEventListener('did-navigate', onDidNavigate);
    webview.addEventListener('did-navigate-in-page', onDidNavigateInPage);
    webview.addEventListener('new-window', onNewWindow);
    webview.addEventListener('crashed', onCrashed);
    webview.addEventListener('media-started-playing', onMediaStartedPlaying);
    webview.addEventListener('media-paused', onMediaPaused);
    webview.addEventListener('update-target-url', onUpdateTargetUrl);
    webview.addEventListener('found-in-page', onFoundInPage);

    return () => {
      webview.removeEventListener('did-start-loading', onDidStartLoading);
      webview.removeEventListener('did-stop-loading', onDidStopLoading);
      webview.removeEventListener('did-finish-load', onDidFinishLoad);
      webview.removeEventListener('page-title-updated', onPageTitleUpdated);
      webview.removeEventListener('page-favicon-updated', onPageFaviconUpdated);
      webview.removeEventListener('did-navigate', onDidNavigate);
      webview.removeEventListener('did-navigate-in-page', onDidNavigateInPage);
      webview.removeEventListener('new-window', onNewWindow);
      webview.removeEventListener('crashed', onCrashed);
      webview.removeEventListener('media-started-playing', onMediaStartedPlaying);
      webview.removeEventListener('media-paused', onMediaPaused);
      webview.removeEventListener('update-target-url', onUpdateTargetUrl);
      webview.removeEventListener('found-in-page', onFoundInPage);
    };
  }, [updateTab, setHoveredLink, setFindResult]);

  // Handle custom navigation events
  useEffect(() => {
    const handleNavigate = (e: Event) => {
      const detail = (e as CustomEvent).detail;
      if (!detail?.url) return;

      if (isInternalPage(detail.url)) {
        // Internal navigation — update store, App.tsx handles rendering
        useBrowserStore.getState().updateTab(activeTabId, {
          url: detail.url,
          title: getInternalPageType(detail.url) || 'New Tab',
          isLoading: false,
          securityStatus: 'internal',
        });
        return;
      }

      const webview = getReadyWebview(activeTabId);
      if (webview) {
        try {
          const currentUrl = webview.getURL();
          if (currentUrl !== detail.url) {
            webview.loadURL(detail.url).catch(console.error);
          }
        } catch {
          try { webview.loadURL(detail.url).catch(console.error); } catch {}
        }
      }
      // If webview doesn't exist yet (just mounted), the src attribute handles the load
    };

    const handleGoBack = () => {
      const webview = getReadyWebview(activeTabId);
      try { if (webview?.canGoBack()) webview.goBack(); } catch {}
    };

    const handleGoForward = () => {
      const webview = getReadyWebview(activeTabId);
      try { if (webview?.canGoForward()) webview.goForward(); } catch {}
    };

    const handleReload = (e: Event) => {
      const detail = (e as CustomEvent).detail;
      const webview = getReadyWebview(activeTabId);
      if (webview) {
        try {
          if (detail?.hard) { webview.reloadIgnoringCache(); }
          else { webview.reload(); }
        } catch {}
      }
    };

    const handleStop = () => {
      const webview = getReadyWebview(activeTabId);
      try { if (webview) webview.stop(); } catch {}
    };

    const handleDevTools = () => {
      const webview = getReadyWebview(activeTabId);
      if (webview) {
        try {
          if (webview.isDevToolsOpened()) { webview.closeDevTools(); }
          else { webview.openDevTools(); }
        } catch {}
      }
    };

    const handleViewSource = () => {
      const webview = getReadyWebview(activeTabId);
      if (webview) {
        try {
          const url = webview.getURL();
          useBrowserStore.getState().createTab('view-source:' + url, true);
        } catch {}
      }
    };

    const handlePrint = () => {
      const webview = getReadyWebview(activeTabId);
      try { if (webview) webview.print(); } catch {}
    };

    const handleGoHome = () => {
      const homeUrl = settings.homePage || NEW_TAB_URL;
      const webview = getReadyWebview(activeTabId);
      if (isInternalPage(homeUrl)) {
        useBrowserStore.getState().updateTab(activeTabId, {
          url: homeUrl, title: 'New Tab', isLoading: false, securityStatus: 'internal',
        });
      } else if (webview) {
        try { webview.loadURL(homeUrl).catch(console.error); } catch {}
      }
    };

    document.addEventListener('nova:navigate', handleNavigate);
    document.addEventListener('nova:go-back', handleGoBack);
    document.addEventListener('nova:go-forward', handleGoForward);
    document.addEventListener('nova:reload', handleReload);
    document.addEventListener('nova:stop', handleStop);
    document.addEventListener('nova:dev-tools', handleDevTools);
    document.addEventListener('nova:view-source', handleViewSource);
    document.addEventListener('nova:print', handlePrint);
    document.addEventListener('nova:go-home', handleGoHome);

    return () => {
      document.removeEventListener('nova:navigate', handleNavigate);
      document.removeEventListener('nova:go-back', handleGoBack);
      document.removeEventListener('nova:go-forward', handleGoForward);
      document.removeEventListener('nova:reload', handleReload);
      document.removeEventListener('nova:stop', handleStop);
      document.removeEventListener('nova:dev-tools', handleDevTools);
      document.removeEventListener('nova:view-source', handleViewSource);
      document.removeEventListener('nova:print', handlePrint);
      document.removeEventListener('nova:go-home', handleGoHome);
    };
  }, [activeTabId, settings.homePage]);

  // Find in page
  useEffect(() => {
    if (!showFindBar || !findText) {
      const webview = getReadyWebview(activeTabId);
      if (webview) {
        try { webview.stopFindInPage('clearSelection'); } catch {}
      }
      return;
    }

    const webview = getReadyWebview(activeTabId);
    if (webview && findText) {
      try { webview.findInPage(findText, { matchCase: findMatchCase }); } catch {}
    }
  }, [findText, findMatchCase, showFindBar, activeTabId]);

  // Zoom level sync
  useEffect(() => {
    if (!activeTab) return;
    const webview = getReadyWebview(activeTabId);
    if (webview) {
      try { webview.setZoomFactor(activeTab.zoomLevel / 100); } catch {}
    }
  }, [activeTab?.zoomLevel, activeTabId]);

  // Mute sync
  useEffect(() => {
    if (!activeTab) return;
    const webview = getReadyWebview(activeTabId);
    if (webview) {
      try { webview.setAudioMuted(activeTab.isMuted); } catch {}
    }
  }, [activeTab?.isMuted, activeTabId]);

  const handleWebviewRef = useCallback((el: HTMLElement | null, tabId: string) => {
    if (el) {
      const webview = el as unknown as Electron.WebviewTag;
      if (!webviewRefs.current.has(tabId)) {
        webviewRefs.current.set(tabId, webview);
        webview.addEventListener('dom-ready', () => {
          readyWebviews.current.add(tabId);
          setupWebview(webview, tabId);
        });
      }
    }
  }, [setupWebview]);

  return (
    <div className="webview-container">
      {tabs.map(tab => {
        const isActive = tab.id === activeTabId;
        const isInternal = isInternalPage(tab.url);

        if (isInternal) {
          return null; // Internal pages rendered by React, not webview
        }

        return (
          <webview
            key={tab.id}
            ref={(el) => handleWebviewRef(el as any, tab.id)}
            className={`webview ${isActive ? 'webview-active' : 'webview-hidden'}`}
            src={tab.url}
            partition={useBrowserStore.getState().isIncognito ? 'persist:incognito' : 'persist:default'}
            allowpopups={'true' as any}
            webpreferences="contextIsolation=yes"
          />
        );
      })}

      {/* Crashed tab overlay */}
      {activeTab?.isCrashed && (
        <div className="webview-crashed">
          <svg width="48" height="48" viewBox="0 0 48 48" opacity="0.5">
            <circle cx="24" cy="24" r="20" fill="none" stroke="currentColor" strokeWidth="2"/>
            <path d="M16 16l16 16M32 16L16 32" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/>
          </svg>
          <h2>This page has crashed</h2>
          <p>Something went wrong while displaying this page.</p>
          <button className="btn btn-primary" onClick={() => {
            const webview = getReadyWebview(activeTabId);
            try { if (webview) webview.reload(); } catch {}
          }}>
            Reload
          </button>
        </div>
      )}
    </div>
  );
};
