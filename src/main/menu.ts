import { Menu, MenuItem, BrowserWindow, shell, app, dialog } from 'electron';
import { IPC } from '../shared/constants';

export function createApplicationMenu(win: BrowserWindow): Menu {
  const template: Electron.MenuItemConstructorOptions[] = [
    {
      label: 'File',
      submenu: [
        { label: 'New Tab', accelerator: 'CmdOrCtrl+T', click: () => win.webContents.send(IPC.TAB_CREATE) },
        { label: 'New Window', accelerator: 'CmdOrCtrl+N', click: () => win.webContents.send(IPC.WINDOW_NEW, { incognito: false }) },
        { label: 'New Incognito Window', accelerator: 'CmdOrCtrl+Shift+N', click: () => win.webContents.send(IPC.WINDOW_NEW, { incognito: true }) },
        { type: 'separator' },
        { label: 'Close Tab', accelerator: 'CmdOrCtrl+W', click: () => win.webContents.send('menu:close-tab') },
        { label: 'Close Window', accelerator: 'CmdOrCtrl+Shift+W', click: () => win.close() },
        { type: 'separator' },
        { label: 'Save Page As...', accelerator: 'CmdOrCtrl+S', click: () => win.webContents.send('menu:save-page') },
        { label: 'Print...', accelerator: 'CmdOrCtrl+P', click: () => win.webContents.send('menu:print') },
        { type: 'separator' },
        { label: 'Exit', accelerator: 'Alt+F4', click: () => app.quit() },
      ],
    },
    {
      label: 'Edit',
      submenu: [
        { role: 'undo' },
        { role: 'redo' },
        { type: 'separator' },
        { role: 'cut' },
        { role: 'copy' },
        { role: 'paste' },
        { role: 'selectAll' },
        { type: 'separator' },
        { label: 'Find...', accelerator: 'CmdOrCtrl+F', click: () => win.webContents.send('menu:find') },
      ],
    },
    {
      label: 'View',
      submenu: [
        { label: 'Reload', accelerator: 'CmdOrCtrl+R', click: () => win.webContents.send('menu:reload') },
        { label: 'Hard Reload', accelerator: 'CmdOrCtrl+Shift+R', click: () => win.webContents.send('menu:hard-reload') },
        { type: 'separator' },
        { label: 'Zoom In', accelerator: 'CmdOrCtrl+=', click: () => win.webContents.send('menu:zoom-in') },
        { label: 'Zoom Out', accelerator: 'CmdOrCtrl+-', click: () => win.webContents.send('menu:zoom-out') },
        { label: 'Reset Zoom', accelerator: 'CmdOrCtrl+0', click: () => win.webContents.send('menu:zoom-reset') },
        { type: 'separator' },
        { label: 'Full Screen', accelerator: 'F11', click: () => win.setFullScreen(!win.isFullScreen()) },
        { type: 'separator' },
        { label: 'Toggle Bookmarks Bar', accelerator: 'CmdOrCtrl+Shift+B', click: () => win.webContents.send('menu:toggle-bookmarks-bar') },
        { label: 'Show Status Bar', click: () => win.webContents.send('menu:toggle-status-bar') },
        { type: 'separator' },
        { label: 'Developer Tools', accelerator: 'F12', click: () => win.webContents.send('menu:dev-tools') },
        { label: 'View Page Source', accelerator: 'CmdOrCtrl+U', click: () => win.webContents.send('menu:view-source') },
        { label: 'JavaScript Console', accelerator: 'CmdOrCtrl+Shift+J', click: () => win.webContents.send('menu:js-console') },
      ],
    },
    {
      label: 'History',
      submenu: [
        { label: 'Show History', accelerator: 'CmdOrCtrl+H', click: () => win.webContents.send('menu:history') },
        { label: 'Reopen Closed Tab', accelerator: 'CmdOrCtrl+Shift+T', click: () => win.webContents.send('menu:reopen-tab') },
        { type: 'separator' },
        { label: 'Clear Browsing Data...', accelerator: 'CmdOrCtrl+Shift+Delete', click: () => win.webContents.send('menu:clear-data') },
      ],
    },
    {
      label: 'Bookmarks',
      submenu: [
        { label: 'Bookmark This Page', accelerator: 'CmdOrCtrl+D', click: () => win.webContents.send('menu:bookmark-page') },
        { label: 'Bookmarks Manager', accelerator: 'CmdOrCtrl+Shift+O', click: () => win.webContents.send('menu:bookmarks-manager') },
        { type: 'separator' },
        { label: 'Import Bookmarks...', click: () => win.webContents.send('menu:import-bookmarks') },
        { label: 'Export Bookmarks...', click: () => win.webContents.send('menu:export-bookmarks') },
      ],
    },
    {
      label: 'Tools',
      submenu: [
        { label: 'Downloads', accelerator: 'CmdOrCtrl+J', click: () => win.webContents.send('menu:downloads') },
        { label: 'Task Manager', accelerator: 'Shift+Esc', click: () => win.webContents.send('menu:task-manager') },
        { type: 'separator' },
        { label: 'Settings', click: () => win.webContents.send('menu:settings') },
      ],
    },
    {
      label: 'Help',
      submenu: [
        { label: 'About NovaBrowser', click: () => win.webContents.send('menu:about') },
        { label: 'Check for Updates...', click: () => win.webContents.send('menu:check-updates') },
      ],
    },
  ];

  const menu = Menu.buildFromTemplate(template);
  return menu;
}

export function createContextMenuTemplate(params: any, win: BrowserWindow): MenuItem[] {
  const items: MenuItem[] = [];

  // Navigation items
  items.push(new MenuItem({ label: 'Back', click: () => win.webContents.send('context:back'), enabled: params.canGoBack }));
  items.push(new MenuItem({ label: 'Forward', click: () => win.webContents.send('context:forward'), enabled: params.canGoForward }));
  items.push(new MenuItem({ label: 'Reload', click: () => win.webContents.send('context:reload') }));
  items.push(new MenuItem({ type: 'separator' }));

  // Link context
  if (params.linkUrl) {
    items.push(new MenuItem({ label: 'Open Link in New Tab', click: () => win.webContents.send('context:open-link-new-tab', params.linkUrl) }));
    items.push(new MenuItem({ label: 'Open Link in New Window', click: () => win.webContents.send('context:open-link-new-window', params.linkUrl) }));
    items.push(new MenuItem({ label: 'Open Link in Incognito', click: () => win.webContents.send('context:open-link-incognito', params.linkUrl) }));
    items.push(new MenuItem({ label: 'Copy Link Address', click: () => { require('electron').clipboard.writeText(params.linkUrl); } }));
    items.push(new MenuItem({ label: 'Save Link As...', click: () => win.webContents.send('context:save-link', params.linkUrl) }));
    items.push(new MenuItem({ type: 'separator' }));
  }

  // Image context
  if (params.imageUrl) {
    items.push(new MenuItem({ label: 'Open Image in New Tab', click: () => win.webContents.send('context:open-image-new-tab', params.imageUrl) }));
    items.push(new MenuItem({ label: 'Save Image As...', click: () => win.webContents.send('context:save-image', params.imageUrl) }));
    items.push(new MenuItem({ label: 'Copy Image', click: () => win.webContents.send('context:copy-image', params.imageUrl) }));
    items.push(new MenuItem({ label: 'Copy Image URL', click: () => { require('electron').clipboard.writeText(params.imageUrl); } }));
    items.push(new MenuItem({ type: 'separator' }));
  }

  // Text selection context
  if (params.selectedText) {
    items.push(new MenuItem({ label: 'Copy', accelerator: 'CmdOrCtrl+C', click: () => { require('electron').clipboard.writeText(params.selectedText); } }));
    items.push(new MenuItem({ label: `Search Google for "${params.selectedText.substring(0, 30)}..."`, click: () => win.webContents.send('context:search-text', params.selectedText) }));
    items.push(new MenuItem({ type: 'separator' }));
  }

  // Editable context
  if (params.isEditable) {
    items.push(new MenuItem({ label: 'Undo', accelerator: 'CmdOrCtrl+Z', role: 'undo' }));
    items.push(new MenuItem({ label: 'Redo', accelerator: 'CmdOrCtrl+Shift+Z', role: 'redo' }));
    items.push(new MenuItem({ type: 'separator' }));
    items.push(new MenuItem({ label: 'Cut', accelerator: 'CmdOrCtrl+X', role: 'cut' }));
    items.push(new MenuItem({ label: 'Copy', accelerator: 'CmdOrCtrl+C', role: 'copy' }));
    items.push(new MenuItem({ label: 'Paste', accelerator: 'CmdOrCtrl+V', role: 'paste' }));
    items.push(new MenuItem({ label: 'Select All', accelerator: 'CmdOrCtrl+A', role: 'selectAll' }));
    items.push(new MenuItem({ type: 'separator' }));
  }

  // General page items
  items.push(new MenuItem({ label: 'Save Page As...', click: () => win.webContents.send('context:save-page') }));
  items.push(new MenuItem({ label: 'Print...', click: () => win.webContents.send('context:print') }));
  items.push(new MenuItem({ type: 'separator' }));
  items.push(new MenuItem({ label: 'View Page Source', click: () => win.webContents.send('context:view-source') }));
  items.push(new MenuItem({ label: 'Inspect Element', click: () => win.webContents.send('context:inspect', { x: params.x, y: params.y }) }));

  return items;
}
