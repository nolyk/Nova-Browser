import React, { useState, useEffect, useCallback } from 'react';
import { useBrowserStore } from '../../store/browserStore';
import './ContextMenu.css';

interface ContextMenuState {
  visible: boolean;
  x: number;
  y: number;
  items: ContextMenuItem[];
}

interface ContextMenuItem {
  label: string;
  action: () => void;
  disabled?: boolean;
  separator?: boolean;
  shortcut?: string;
}

export const ContextMenu: React.FC = () => {
  const [menu, setMenu] = useState<ContextMenuState>({ visible: false, x: 0, y: 0, items: [] });
  const { createTab, tabs, activeTabId } = useBrowserStore();
  const activeTab = tabs.find(t => t.id === activeTabId);

  const hideMenu = useCallback(() => {
    setMenu(prev => ({ ...prev, visible: false }));
  }, []);

  useEffect(() => {
    const handleContextMenu = (e: MouseEvent) => {
      // Only handle context menu on the main app area (not webviews)
      const target = e.target as HTMLElement;
      if (target.closest('webview') || target.tagName === 'WEBVIEW') return;

      e.preventDefault();
      const items: ContextMenuItem[] = [];

      // Check if text is selected
      const selection = window.getSelection()?.toString();

      if (selection) {
        items.push({ label: 'Copy', action: () => navigator.clipboard.writeText(selection), shortcut: 'Ctrl+C' });
        items.push({
          label: `Search for "${selection.substring(0, 25)}${selection.length > 25 ? '...' : ''}"`,
          action: () => {
            const url = `https://www.google.com/search?q=${encodeURIComponent(selection)}`;
            createTab(url, true);
          }
        });
        items.push({ label: '', action: () => {}, separator: true });
      }

      // Check for editable elements
      const isEditable = target instanceof HTMLInputElement || target instanceof HTMLTextAreaElement || target.isContentEditable;
      if (isEditable) {
        items.push({ label: 'Cut', action: () => document.execCommand('cut'), shortcut: 'Ctrl+X' });
        items.push({ label: 'Copy', action: () => document.execCommand('copy'), shortcut: 'Ctrl+C' });
        items.push({ label: 'Paste', action: () => document.execCommand('paste'), shortcut: 'Ctrl+V' });
        items.push({ label: 'Select All', action: () => document.execCommand('selectAll'), shortcut: 'Ctrl+A' });
        items.push({ label: '', action: () => {}, separator: true });
      }

      // Standard page items
      items.push({
        label: 'Back',
        action: () => document.dispatchEvent(new CustomEvent('nova:go-back')),
        disabled: !activeTab?.canGoBack,
      });
      items.push({
        label: 'Forward',
        action: () => document.dispatchEvent(new CustomEvent('nova:go-forward')),
        disabled: !activeTab?.canGoForward,
      });
      items.push({
        label: 'Reload',
        action: () => document.dispatchEvent(new CustomEvent('nova:reload', { detail: { hard: false } })),
        shortcut: 'Ctrl+R',
      });
      items.push({ label: '', action: () => {}, separator: true });

      items.push({
        label: 'View Page Source',
        action: () => document.dispatchEvent(new CustomEvent('nova:view-source')),
        shortcut: 'Ctrl+U',
      });
      items.push({
        label: 'Inspect Element',
        action: () => document.dispatchEvent(new CustomEvent('nova:dev-tools')),
        shortcut: 'F12',
      });

      // Position menu within viewport
      const x = Math.min(e.clientX, window.innerWidth - 220);
      const y = Math.min(e.clientY, window.innerHeight - items.length * 32 - 20);

      setMenu({ visible: true, x, y, items });
    };

    const handleClick = () => hideMenu();
    const handleKeyDown = (e: KeyboardEvent) => { if (e.key === 'Escape') hideMenu(); };

    document.addEventListener('contextmenu', handleContextMenu);
    document.addEventListener('click', handleClick);
    document.addEventListener('keydown', handleKeyDown);

    return () => {
      document.removeEventListener('contextmenu', handleContextMenu);
      document.removeEventListener('click', handleClick);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [activeTab, createTab, hideMenu]);

  if (!menu.visible) return null;

  return (
    <div
      className="context-menu dropdown"
      style={{ position: 'fixed', left: menu.x, top: menu.y }}
      role="menu"
    >
      {menu.items.map((item, idx) => {
        if (item.separator) {
          return <div key={idx} className="dropdown-separator" />;
        }
        return (
          <button
            key={idx}
            className="dropdown-item"
            onClick={() => { item.action(); hideMenu(); }}
            disabled={item.disabled}
            role="menuitem"
          >
            <span>{item.label}</span>
            {item.shortcut && <span className="context-menu-shortcut">{item.shortcut}</span>}
          </button>
        );
      })}
    </div>
  );
};
