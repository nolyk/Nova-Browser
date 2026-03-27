import { protocol, app } from 'electron';
import path from 'path';
import fs from 'fs';
import { INTERNAL_PAGES } from '../shared/constants';

export function setupProtocolHandlers(): void {
  // Register nova:// protocol for internal pages
  protocol.registerFileProtocol('nova', (request, callback) => {
    const url = request.url.replace('nova://', '');
    const pageName = url.split('/')[0].split('?')[0];

    // All internal pages are served from the renderer
    const filePath = path.join(__dirname, '..', 'renderer', 'index.html');
    callback({ path: filePath });
  });
}

export function isInternalUrl(url: string): boolean {
  return url.startsWith('nova://') || INTERNAL_PAGES.some(p => url.startsWith(p));
}

export function getInternalPageName(url: string): string | null {
  if (!url.startsWith('nova://')) return null;
  return url.replace('nova://', '').split('/')[0].split('?')[0];
}

export function registerAsDefaultBrowser(): void {
  if (process.platform === 'win32') {
    app.setAsDefaultProtocolClient('http');
    app.setAsDefaultProtocolClient('https');
  }
}

export function setupCustomProtocols(): void {
  // Register custom protocol schemes before app is ready
  protocol.registerSchemesAsPrivileged([
    {
      scheme: 'nova',
      privileges: {
        standard: true,
        secure: true,
        supportFetchAPI: true,
        corsEnabled: true,
        stream: true,
      },
    },
  ]);
}
