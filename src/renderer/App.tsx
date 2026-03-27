import React, { useEffect, useState, useCallback } from 'react';
import { useBrowserStore } from './store/browserStore';
import { useSettingsStore } from './store/settingsStore';
import { useKeyboardShortcuts } from './hooks/useKeyboardShortcuts';
import { isInternalPage, getInternalPageType } from './utils/url';
import { IPC, NEW_TAB_URL } from '../shared/constants';

// Components
import { TitleBar } from './components/TitleBar/TitleBar';
import { TabBar } from './components/TabBar/TabBar';
import { NavigationButtons } from './components/NavigationButtons/NavigationButtons';
import { AddressBar } from './components/AddressBar/AddressBar';
import { BookmarksBar } from './components/BookmarksBar/BookmarksBar';
import { WebViewContainer } from './components/WebViewContainer/WebViewContainer';
import { FindBar } from './components/FindBar/FindBar';
import { DownloadShelf } from './components/DownloadShelf/DownloadShelf';
import { StatusBar } from './components/StatusBar/StatusBar';
import { ContextMenu } from './components/ContextMenu/ContextMenu';
import { SidebarPanel } from './components/SidebarPanel/SidebarPanel';
import { useSidebarStore } from './store/sidebarStore';
import { ClearDataDialog } from './components/Dialogs/ClearDataDialog';
import { AdBlockerShield } from './components/AdBlockerShield/AdBlockerShield';
import { ScreenshotTool } from './components/ScreenshotTool/ScreenshotTool';
import { startSleepTimer } from './store/sleepingTabsStore';
import { VerticalTabs } from './components/VerticalTabs/VerticalTabs';
import { useVerticalTabsStore } from './store/verticalTabsStore';
import { WorkspaceSwitcher, WorkspaceIndicator } from './components/WorkspaceSwitcher/WorkspaceSwitcher';
import { VpnPopup } from './components/VpnPopup/VpnPopup';
import { SplitView } from './components/SplitView/SplitView';
import { useSplitViewStore } from './store/splitViewStore';

// Pages
import { NewTab } from './pages/NewTab/NewTab';
import { Settings } from './pages/Settings/Settings';
import { History } from './pages/History/History';
import { Downloads } from './pages/Downloads/Downloads';
import { Bookmarks } from './pages/Bookmarks/Bookmarks';
import { Passwords } from './pages/Passwords/Passwords';
import { TaskManager } from './pages/TaskManager/TaskManager';

const App: React.FC = () => {
  const store = useBrowserStore();
  const settingsStore = useSettingsStore();
  const verticalTabs = useVerticalTabsStore();
  const splitView = useSplitViewStore();
  const [showClearDataDialog, setShowClearDataDialog] = useState(false);
  const [isIncognito, setIsIncognito] = useState(false);
  const [showScreenshot, setShowScreenshot] = useState(false);

  // Initialize keyboard shortcuts
  useKeyboardShortcuts();

  // Load settings on mount
  useEffect(() => {
    settingsStore.loadSettings();
    startSleepTimer();
  }, []);

  // Create initial tab if none exist
  useEffect(() => {
    if (store.tabs.length === 0) {
      store.createTab(NEW_TAB_URL, true);
    }
  }, []);

  // Listen for IPC events from main process
  useEffect(() => {
    if (!window.electronAPI) return;

    const cleanups: (() => void)[] = [];

    // Window maximized state
    cleanups.push(window.electronAPI.on(IPC.WINDOW_MAXIMIZED_STATE, (maximized: boolean) => {
      store.setIsMaximized(maximized);
    }));

    // Check initial maximized state
    window.electronAPI.windowIsMaximized().then((max: boolean) => store.setIsMaximized(max));

    // Fullscreen changes
    cleanups.push(window.electronAPI.on('window:fullscreen-changed', (fs: boolean) => {
      store.setIsFullScreen(fs);
    }));

    // Settings changes from other windows
    cleanups.push(window.electronAPI.on(IPC.SETTINGS_CHANGED, (newSettings: any) => {
      settingsStore.updateSettings(newSettings);
    }));

    // New download notification
    cleanups.push(window.electronAPI.on(IPC.DOWNLOADS_NEW, (dl: any) => {
      store.addDownload(dl);
    }));

    // Download updates
    cleanups.push(window.electronAPI.on(IPC.DOWNLOADS_UPDATED, (dl: any) => {
      store.updateDownload(dl.id, dl);
    }));

    // Tab create from main process
    cleanups.push(window.electronAPI.on(IPC.TAB_CREATE, (opts: any) => {
      store.createTab(opts?.url || NEW_TAB_URL, true);
    }));

    // Incognito mode
    cleanups.push(window.electronAPI.on('window:incognito', () => {
      setIsIncognito(true);
      store.setIsIncognito(true);
      document.documentElement.setAttribute('data-theme', 'incognito');
    }));

    // Menu commands
    cleanups.push(window.electronAPI.on('menu:close-tab', () => {
      if (store.activeTabId) store.closeTab(store.activeTabId);
    }));
    cleanups.push(window.electronAPI.on('menu:find', () => store.setShowFindBar(true)));
    cleanups.push(window.electronAPI.on('menu:reload', () => {
      document.dispatchEvent(new CustomEvent('nova:reload', { detail: { hard: false } }));
    }));
    cleanups.push(window.electronAPI.on('menu:hard-reload', () => {
      document.dispatchEvent(new CustomEvent('nova:reload', { detail: { hard: true } }));
    }));
    cleanups.push(window.electronAPI.on('menu:zoom-in', () => {
      if (store.activeTabId) store.zoomIn(store.activeTabId);
    }));
    cleanups.push(window.electronAPI.on('menu:zoom-out', () => {
      if (store.activeTabId) store.zoomOut(store.activeTabId);
    }));
    cleanups.push(window.electronAPI.on('menu:zoom-reset', () => {
      if (store.activeTabId) store.resetZoom(store.activeTabId);
    }));
    cleanups.push(window.electronAPI.on('menu:toggle-bookmarks-bar', () => {
      store.setShowBookmarksBar(!store.showBookmarksBar);
    }));
    cleanups.push(window.electronAPI.on('menu:toggle-status-bar', () => {
      store.setShowStatusBar(!store.showStatusBar);
    }));
    cleanups.push(window.electronAPI.on('menu:dev-tools', () => {
      document.dispatchEvent(new CustomEvent('nova:dev-tools'));
    }));
    cleanups.push(window.electronAPI.on('menu:view-source', () => {
      document.dispatchEvent(new CustomEvent('nova:view-source'));
    }));
    cleanups.push(window.electronAPI.on('menu:js-console', () => {
      document.dispatchEvent(new CustomEvent('nova:dev-tools'));
    }));
    cleanups.push(window.electronAPI.on('menu:history', () => {
      store.createTab('nova://history', true);
    }));
    cleanups.push(window.electronAPI.on('menu:reopen-tab', () => {
      store.reopenLastClosed();
    }));
    cleanups.push(window.electronAPI.on('menu:clear-data', () => {
      setShowClearDataDialog(true);
    }));
    cleanups.push(window.electronAPI.on('menu:bookmark-page', () => {
      document.dispatchEvent(new CustomEvent('nova:bookmark-page'));
    }));
    cleanups.push(window.electronAPI.on('menu:bookmarks-manager', () => {
      store.createTab('nova://bookmarks', true);
    }));
    cleanups.push(window.electronAPI.on('menu:downloads', () => {
      store.createTab('nova://downloads', true);
    }));
    cleanups.push(window.electronAPI.on('menu:settings', () => {
      store.createTab('nova://settings', true);
    }));
    cleanups.push(window.electronAPI.on('menu:task-manager', () => {
      store.createTab('nova://task-manager', true);
    }));
    cleanups.push(window.electronAPI.on('menu:print', () => {
      document.dispatchEvent(new CustomEvent('nova:print'));
    }));
    cleanups.push(window.electronAPI.on('menu:about', () => {
      store.createTab('nova://settings', true);
    }));

    return () => {
      cleanups.forEach(cleanup => { if (typeof cleanup === 'function') cleanup(); });
    };
  }, []);

  // Global navigation handler — ensures URL updates work even when WebViewContainer isn't mounted
  useEffect(() => {
    const handleGlobalNavigate = (e: Event) => {
      const detail = (e as CustomEvent).detail;
      if (!detail?.url || !store.activeTabId) return;
      const url = detail.url;
      // Always update the tab URL in store so React can mount the right component
      if (isInternalPage(url)) {
        store.updateTab(store.activeTabId, {
          url,
          title: getInternalPageType(url) || 'New Tab',
          isLoading: false,
          securityStatus: 'internal',
        });
      } else {
        // URL already updated by AddressBar; ensure it's set for other callers too
        const tab = store.tabs.find(t => t.id === store.activeTabId);
        if (tab && isInternalPage(tab.url)) {
          store.updateTab(store.activeTabId, { url, isLoading: true });
        }
      }
    };

    document.addEventListener('nova:navigate', handleGlobalNavigate);
    return () => document.removeEventListener('nova:navigate', handleGlobalNavigate);
  }, [store.activeTabId]);

  // Listen for custom clear-data event
  useEffect(() => {
    const handler = () => setShowClearDataDialog(true);
    document.addEventListener('nova:clear-data', handler);
    return () => document.removeEventListener('nova:clear-data', handler);
  }, []);

  // Global keyboard shortcuts for new features
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      // Screenshot: Ctrl+Shift+S
      if (e.ctrlKey && e.shiftKey && e.key === 'S') {
        e.preventDefault();
        setShowScreenshot(true);
      }
      // Vertical tabs toggle: Ctrl+Shift+V
      if (e.ctrlKey && e.shiftKey && e.key === 'V') {
        e.preventDefault();
        verticalTabs.toggle();
      }
      // Split view: Ctrl+Shift+L
      if (e.ctrlKey && e.shiftKey && e.key === 'L') {
        e.preventDefault();
        if (splitView.enabled) {
          splitView.deactivate();
        } else if (store.tabs.length >= 2) {
          const activeId = store.activeTabId;
          const otherId = store.tabs.find(t => t.id !== activeId)?.id;
          if (activeId && otherId) splitView.activate('horizontal', activeId, otherId);
        }
      }
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, []);

  // Apply settings
  useEffect(() => {
    const { settings } = settingsStore;
    store.setShowBookmarksBar(settings.showBookmarksBar);
    store.setShowStatusBar(settings.showStatusBar);

    // Apply custom CSS
    let customStyleEl = document.getElementById('nova-custom-css');
    if (settings.customCss) {
      if (!customStyleEl) {
        customStyleEl = document.createElement('style');
        customStyleEl.id = 'nova-custom-css';
        document.head.appendChild(customStyleEl);
      }
      customStyleEl.textContent = settings.customCss;
    } else if (customStyleEl) {
      customStyleEl.remove();
    }
  }, [settingsStore.settings]);

  // Get active tab and determine if it's an internal page
  const activeTab = store.tabs.find(t => t.id === store.activeTabId);
  const isActiveInternal = activeTab ? isInternalPage(activeTab.url) : true;
  const internalPageType = activeTab ? getInternalPageType(activeTab.url) : 'newtab';

  const renderInternalPage = () => {
    switch (internalPageType) {
      case 'newtab': return <NewTab />;
      case 'settings': return <Settings />;
      case 'history': return <History />;
      case 'downloads': return <Downloads />;
      case 'bookmarks': return <Bookmarks />;
      case 'passwords': return <Passwords />;
      case 'task-manager': return <TaskManager />;
      default: return <NewTab />;
    }
  };

  // Menu button dropdown
  const [showMenuDropdown, setShowMenuDropdown] = useState(false);

  const handleMenuAction = useCallback((action: string) => {
    setShowMenuDropdown(false);
    switch (action) {
      case 'new-tab': store.createTab(NEW_TAB_URL, true); break;
      case 'new-window': window.electronAPI?.windowNew(false); break;
      case 'new-incognito': window.electronAPI?.windowNew(true); break;
      case 'history': store.createTab('nova://history', true); break;
      case 'downloads': store.createTab('nova://downloads', true); break;
      case 'bookmarks': store.createTab('nova://bookmarks', true); break;
      case 'passwords': store.createTab('nova://passwords', true); break;
      case 'settings': store.createTab('nova://settings', true); break;
      case 'task-manager': store.createTab('nova://task-manager', true); break;
      case 'print': document.dispatchEvent(new CustomEvent('nova:print')); break;
      case 'find': store.setShowFindBar(true); break;
      case 'zoom-in': if (store.activeTabId) store.zoomIn(store.activeTabId); break;
      case 'zoom-out': if (store.activeTabId) store.zoomOut(store.activeTabId); break;
      case 'zoom-reset': if (store.activeTabId) store.resetZoom(store.activeTabId); break;
      case 'fullscreen': window.electronAPI?.windowFullscreen(!store.isFullScreen); break;
      case 'dev-tools': document.dispatchEvent(new CustomEvent('nova:dev-tools')); break;
      case 'clear-data': setShowClearDataDialog(true); break;
      case 'sidebar-history': useSidebarStore.getState().toggleApp('history'); break;
      case 'sidebar-bookmarks': useSidebarStore.getState().toggleApp('bookmarks'); break;
      case 'sidebar-downloads': useSidebarStore.getState().toggleApp('downloads'); break;
      case 'sidebar-toggle': useSidebarStore.getState().toggle(); break;
      case 'sidebar-ai': useSidebarStore.getState().toggleApp('ai'); break;
      case 'vertical-tabs': useVerticalTabsStore.getState().toggle(); break;
      case 'split-view': {
        const sv = useSplitViewStore.getState();
        if (sv.enabled) { sv.deactivate(); } else if (store.tabs.length >= 2) {
          const aid = store.activeTabId;
          const oid = store.tabs.find(t => t.id !== aid)?.id;
          if (aid && oid) sv.activate('horizontal', aid, oid);
        }
        break;
      }
      case 'screenshot': setShowScreenshot(true); break;
    }
  }, [store.activeTabId, store.isFullScreen, store.showSidebar, store.sidebarPanel]);

  return (
    <div className={`app ${isIncognito ? 'app-incognito' : ''} ${store.isFullScreen ? 'app-fullscreen' : ''}`}>
      {/* Title Bar */}
      {!store.isFullScreen && <TitleBar />}

      {/* Tab Bar (hidden when vertical tabs enabled) */}
      {!verticalTabs.enabled && <TabBar />}

      {/* Workspace indicator line */}
      <WorkspaceIndicator />

      {/* Toolbar */}
      <div className="toolbar">
        <WorkspaceSwitcher />
        <NavigationButtons />
        <AddressBar />
        <AdBlockerShield />
        <VpnPopup />
        {/* Screenshot button */}
        <button
          className="icon-btn tooltip"
          data-tooltip="Screenshot (Ctrl+Shift+S)"
          onClick={() => setShowScreenshot(true)}
          aria-label="Take screenshot"
        >
          <svg width="16" height="16" viewBox="0 0 16 16"><rect x="1" y="4" width="14" height="10" rx="2" fill="none" stroke="currentColor" strokeWidth="1.3"/><circle cx="8" cy="9" r="3" fill="none" stroke="currentColor" strokeWidth="1.3"/><path d="M5 4V3a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v1" stroke="currentColor" strokeWidth="1.2" fill="none"/></svg>
        </button>
        {/* Menu/Hamburger button */}
        <div className="toolbar-menu-wrapper" style={{ position: 'relative' }}>
          <button
            className="icon-btn tooltip"
            data-tooltip="Menu"
            onClick={() => setShowMenuDropdown(!showMenuDropdown)}
            aria-label="Browser menu"
            aria-expanded={showMenuDropdown}
          >
            <svg width="16" height="16" viewBox="0 0 16 16">
              <circle cx="8" cy="3" r="1.5" fill="currentColor"/>
              <circle cx="8" cy="8" r="1.5" fill="currentColor"/>
              <circle cx="8" cy="13" r="1.5" fill="currentColor"/>
            </svg>
          </button>

          {showMenuDropdown && (
            <>
              <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, zIndex: 99 }} onClick={() => setShowMenuDropdown(false)} />
              <div className="dropdown" style={{ position: 'absolute', top: '100%', right: 0, marginTop: 4, width: 260, zIndex: 100 }}>
                <button className="dropdown-item" onClick={() => handleMenuAction('new-tab')}>
                  <span>New tab</span><span className="context-menu-shortcut">Ctrl+T</span>
                </button>
                <button className="dropdown-item" onClick={() => handleMenuAction('new-window')}>
                  <span>New window</span><span className="context-menu-shortcut">Ctrl+N</span>
                </button>
                <button className="dropdown-item" onClick={() => handleMenuAction('new-incognito')}>
                  <span>New incognito window</span><span className="context-menu-shortcut">Ctrl+Shift+N</span>
                </button>
                <div className="dropdown-separator" />

                {/* Zoom controls inline */}
                <div style={{ display: 'flex', alignItems: 'center', padding: '4px 12px', gap: 4 }}>
                  <span style={{ flex: 1, fontSize: 'var(--font-size-md)' }}>Zoom</span>
                  <button className="icon-btn" onClick={() => handleMenuAction('zoom-out')} title="Zoom out">
                    <svg width="12" height="12" viewBox="0 0 12 12"><path d="M2 6h8" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/></svg>
                  </button>
                  <span style={{ fontSize: 'var(--font-size-sm)', minWidth: 32, textAlign: 'center' }}>
                    {activeTab?.zoomLevel || 100}%
                  </span>
                  <button className="icon-btn" onClick={() => handleMenuAction('zoom-in')} title="Zoom in">
                    <svg width="12" height="12" viewBox="0 0 12 12"><path d="M6 2v8M2 6h8" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/></svg>
                  </button>
                  <button className="icon-btn" onClick={() => handleMenuAction('fullscreen')} title="Full screen">
                    <svg width="12" height="12" viewBox="0 0 12 12"><path d="M1 4V1h3M8 1h3v3M11 8v3H8M4 11H1V8" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" fill="none"/></svg>
                  </button>
                </div>
                <div className="dropdown-separator" />

                <button className="dropdown-item" onClick={() => handleMenuAction('history')}>
                  <span>History</span><span className="context-menu-shortcut">Ctrl+H</span>
                </button>
                <button className="dropdown-item" onClick={() => handleMenuAction('downloads')}>
                  <span>Downloads</span><span className="context-menu-shortcut">Ctrl+J</span>
                </button>
                <button className="dropdown-item" onClick={() => handleMenuAction('bookmarks')}>
                  <span>Bookmarks</span><span className="context-menu-shortcut">Ctrl+Shift+O</span>
                </button>
                <button className="dropdown-item" onClick={() => handleMenuAction('passwords')}>
                  <span>Passwords</span>
                </button>
                <div className="dropdown-separator" />

                <button className="dropdown-item" onClick={() => handleMenuAction('sidebar-toggle')}>
                  <span>Toggle sidebar</span><span className="context-menu-shortcut">Ctrl+B</span>
                </button>
                <button className="dropdown-item" onClick={() => handleMenuAction('sidebar-ai')}>
                  <span>AI Assistant</span>
                </button>
                <button className="dropdown-item" onClick={() => handleMenuAction('vertical-tabs')}>
                  <span>Vertical tabs</span><span className="context-menu-shortcut">Ctrl+Shift+V</span>
                </button>
                <button className="dropdown-item" onClick={() => handleMenuAction('split-view')}>
                  <span>Split view</span><span className="context-menu-shortcut">Ctrl+Shift+L</span>
                </button>
                <button className="dropdown-item" onClick={() => handleMenuAction('screenshot')}>
                  <span>Screenshot</span><span className="context-menu-shortcut">Ctrl+Shift+S</span>
                </button>
                <div className="dropdown-separator" />

                <button className="dropdown-item" onClick={() => handleMenuAction('find')}>
                  <span>Find...</span><span className="context-menu-shortcut">Ctrl+F</span>
                </button>
                <button className="dropdown-item" onClick={() => handleMenuAction('print')}>
                  <span>Print...</span><span className="context-menu-shortcut">Ctrl+P</span>
                </button>
                <div className="dropdown-separator" />

                <button className="dropdown-item" onClick={() => handleMenuAction('dev-tools')}>
                  <span>Developer tools</span><span className="context-menu-shortcut">F12</span>
                </button>
                <button className="dropdown-item" onClick={() => handleMenuAction('task-manager')}>
                  <span>Task manager</span><span className="context-menu-shortcut">Shift+Esc</span>
                </button>
                <button className="dropdown-item" onClick={() => handleMenuAction('clear-data')}>
                  <span>Clear browsing data...</span><span className="context-menu-shortcut">Ctrl+Shift+Del</span>
                </button>
                <div className="dropdown-separator" />
                <button className="dropdown-item" onClick={() => handleMenuAction('settings')}>
                  <span>Settings</span>
                </button>
              </div>
            </>
          )}
        </div>
      </div>

      {/* Incognito indicator */}
      {isIncognito && (
        <div className="incognito-indicator">
          <svg width="14" height="14" viewBox="0 0 16 16">
            <circle cx="8" cy="6" r="3" fill="none" stroke="currentColor" strokeWidth="1.3"/>
            <path d="M2 14c0-3 2.7-5 6-5s6 2 6 5" fill="none" stroke="currentColor" strokeWidth="1.3"/>
            <path d="M4 6h8" stroke="currentColor" strokeWidth="2"/>
          </svg>
          <span>You're in private mode</span>
        </div>
      )}

      {/* Bookmarks Bar */}
      {store.showBookmarksBar && <BookmarksBar />}

      {/* Main Content Area */}
      <div className="main-content">
        {/* Vertical Tabs (left side) */}
        {verticalTabs.enabled && (
          <VerticalTabs
            width={verticalTabs.width}
            collapsed={verticalTabs.collapsed}
            onWidthChange={(w) => verticalTabs.setWidth(w)}
            onToggleCollapse={() => verticalTabs.setCollapsed(!verticalTabs.collapsed)}
          />
        )}

        <div className="content-area">
          {/* Find Bar */}
          <div style={{ position: 'relative' }}>
            <FindBar />
          </div>

          {/* Split View or normal content */}
          {splitView.enabled ? (
            <SplitView />
          ) : isActiveInternal ? (
            <div className="internal-page-container">
              {renderInternalPage()}
            </div>
          ) : (
            <WebViewContainer />
          )}
        </div>

        {/* Sidebar */}
        <SidebarPanel />
      </div>

      {/* Download Shelf */}
      <DownloadShelf />

      {/* Status Bar */}
      <StatusBar />

      {/* Context Menu */}
      <ContextMenu />

      {/* Clear Data Dialog */}
      <ClearDataDialog isOpen={showClearDataDialog} onClose={() => setShowClearDataDialog(false)} />

      {/* Screenshot Tool */}
      {showScreenshot && <ScreenshotTool onClose={() => setShowScreenshot(false)} />}
    </div>
  );
};

export default App;
