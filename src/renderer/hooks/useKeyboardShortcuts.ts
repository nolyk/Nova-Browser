import { useEffect } from 'react';
import { useBrowserStore } from '../store/browserStore';
import { useSettingsStore } from '../store/settingsStore';
import { NEW_TAB_URL, SETTINGS_URL, HISTORY_URL, DOWNLOADS_URL, BOOKMARKS_URL } from '../../shared/constants';

export function useKeyboardShortcuts(): void {
  const store = useBrowserStore();
  const settingsStore = useSettingsStore();

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const ctrl = e.ctrlKey || e.metaKey;
      const shift = e.shiftKey;
      const alt = e.altKey;

      // Ctrl+T: New Tab
      if (ctrl && !shift && e.key === 't') {
        e.preventDefault();
        store.createTab(NEW_TAB_URL, true);
      }

      // Ctrl+W: Close Tab
      if (ctrl && !shift && e.key === 'w') {
        e.preventDefault();
        if (store.activeTabId) store.closeTab(store.activeTabId);
      }

      // Ctrl+Shift+T: Reopen Closed Tab
      if (ctrl && shift && e.key === 'T') {
        e.preventDefault();
        store.reopenLastClosed();
      }

      // Ctrl+Tab: Next Tab
      if (ctrl && !shift && e.key === 'Tab') {
        e.preventDefault();
        const tabs = store.tabs;
        const idx = tabs.findIndex(t => t.id === store.activeTabId);
        const nextIdx = (idx + 1) % tabs.length;
        store.activateTab(tabs[nextIdx].id);
      }

      // Ctrl+Shift+Tab: Previous Tab
      if (ctrl && shift && e.key === 'Tab') {
        e.preventDefault();
        const tabs = store.tabs;
        const idx = tabs.findIndex(t => t.id === store.activeTabId);
        const prevIdx = (idx - 1 + tabs.length) % tabs.length;
        store.activateTab(tabs[prevIdx].id);
      }

      // Ctrl+L / F6: Focus Address Bar
      if ((ctrl && e.key === 'l') || e.key === 'F6') {
        e.preventDefault();
        store.setOmniboxFocused(true);
      }

      // Alt+D: Focus Address Bar
      if (alt && e.key === 'd') {
        e.preventDefault();
        store.setOmniboxFocused(true);
      }

      // Ctrl+D: Bookmark
      if (ctrl && !shift && e.key === 'd') {
        e.preventDefault();
        // Handled by AddressBar component
        document.dispatchEvent(new CustomEvent('nova:bookmark-page'));
      }

      // Ctrl+H: History
      if (ctrl && !shift && e.key === 'h') {
        e.preventDefault();
        store.createTab(HISTORY_URL, true);
      }

      // Ctrl+J: Downloads
      if (ctrl && !shift && e.key === 'j') {
        e.preventDefault();
        store.createTab(DOWNLOADS_URL, true);
      }

      // Ctrl+F: Find
      if (ctrl && !shift && e.key === 'f') {
        e.preventDefault();
        store.setShowFindBar(true);
      }

      // Escape: Close Find Bar
      if (e.key === 'Escape') {
        if (store.showFindBar) {
          store.setShowFindBar(false);
        }
      }

      // Ctrl+P: Print
      if (ctrl && !shift && e.key === 'p') {
        e.preventDefault();
        document.dispatchEvent(new CustomEvent('nova:print'));
      }

      // Ctrl+R / F5: Reload
      if ((ctrl && !shift && e.key === 'r') || e.key === 'F5') {
        e.preventDefault();
        document.dispatchEvent(new CustomEvent('nova:reload', { detail: { hard: false } }));
      }

      // Ctrl+Shift+R: Hard Reload
      if (ctrl && shift && e.key === 'R') {
        e.preventDefault();
        document.dispatchEvent(new CustomEvent('nova:reload', { detail: { hard: true } }));
      }

      // Ctrl+Shift+Delete: Clear Browsing Data
      if (ctrl && shift && e.key === 'Delete') {
        e.preventDefault();
        document.dispatchEvent(new CustomEvent('nova:clear-data'));
      }

      // Ctrl+Shift+N: New Incognito Window
      if (ctrl && shift && e.key === 'N') {
        e.preventDefault();
        if (window.electronAPI) window.electronAPI.windowNew(true);
      }

      // Ctrl+N: New Window
      if (ctrl && !shift && e.key === 'n') {
        e.preventDefault();
        if (window.electronAPI) window.electronAPI.windowNew(false);
      }

      // F11: Full Screen
      if (e.key === 'F11') {
        e.preventDefault();
        if (window.electronAPI) window.electronAPI.windowFullscreen(!store.isFullScreen);
      }

      // F12: DevTools
      if (e.key === 'F12') {
        e.preventDefault();
        document.dispatchEvent(new CustomEvent('nova:dev-tools'));
      }

      // Ctrl+0: Reset Zoom
      if (ctrl && e.key === '0') {
        e.preventDefault();
        if (store.activeTabId) store.resetZoom(store.activeTabId);
      }

      // Ctrl+=: Zoom In
      if (ctrl && (e.key === '=' || e.key === '+')) {
        e.preventDefault();
        if (store.activeTabId) store.zoomIn(store.activeTabId);
      }

      // Ctrl+-: Zoom Out
      if (ctrl && e.key === '-') {
        e.preventDefault();
        if (store.activeTabId) store.zoomOut(store.activeTabId);
      }

      // Ctrl+1-8: Switch to tab 1-8
      if (ctrl && !shift && e.key >= '1' && e.key <= '8') {
        e.preventDefault();
        const idx = parseInt(e.key) - 1;
        if (idx < store.tabs.length) {
          store.activateTab(store.tabs[idx].id);
        }
      }

      // Ctrl+9: Switch to last tab
      if (ctrl && e.key === '9') {
        e.preventDefault();
        if (store.tabs.length > 0) {
          store.activateTab(store.tabs[store.tabs.length - 1].id);
        }
      }

      // Alt+Left: Back
      if (alt && e.key === 'ArrowLeft') {
        e.preventDefault();
        document.dispatchEvent(new CustomEvent('nova:go-back'));
      }

      // Alt+Right: Forward
      if (alt && e.key === 'ArrowRight') {
        e.preventDefault();
        document.dispatchEvent(new CustomEvent('nova:go-forward'));
      }

      // Alt+Home: Home
      if (alt && e.key === 'Home') {
        e.preventDefault();
        document.dispatchEvent(new CustomEvent('nova:go-home'));
      }

      // Ctrl+Shift+B: Toggle Bookmarks Bar
      if (ctrl && shift && e.key === 'B') {
        e.preventDefault();
        store.setShowBookmarksBar(!store.showBookmarksBar);
      }

      // Ctrl+Shift+O: Bookmarks Manager
      if (ctrl && shift && e.key === 'O') {
        e.preventDefault();
        store.createTab(BOOKMARKS_URL, true);
      }

      // Ctrl+U: View Source
      if (ctrl && !shift && e.key === 'u') {
        e.preventDefault();
        document.dispatchEvent(new CustomEvent('nova:view-source'));
      }

      // Ctrl+Shift+J: JS Console
      if (ctrl && shift && e.key === 'J') {
        e.preventDefault();
        document.dispatchEvent(new CustomEvent('nova:dev-tools'));
      }

      // Shift+Escape: Task Manager
      if (shift && e.key === 'Escape') {
        e.preventDefault();
        store.createTab('nova://task-manager', true);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [store.activeTabId, store.tabs.length, store.showFindBar, store.isFullScreen, store.showBookmarksBar]);
}
