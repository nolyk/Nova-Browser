import { getDatabase } from './db';
import { BrowserSettings, SitePermission, CookieRule } from '../../shared/types';
import { DEFAULT_SETTINGS } from '../../shared/constants';

export function getSettings(): BrowserSettings {
  const db = getDatabase();
  const rows = db.prepare('SELECT key, value FROM settings').all() as any[];
  const stored: Record<string, any> = {};
  rows.forEach(row => {
    try {
      stored[row.key] = JSON.parse(row.value);
    } catch {
      stored[row.key] = row.value;
    }
  });

  return { ...DEFAULT_SETTINGS, ...stored } as BrowserSettings;
}

export function updateSettings(updates: Partial<BrowserSettings>): BrowserSettings {
  const db = getDatabase();
  const upsert = db.prepare('INSERT OR REPLACE INTO settings (key, value) VALUES (?, ?)');

  const transaction = db.transaction(() => {
    Object.entries(updates).forEach(([key, value]) => {
      upsert.run(key, JSON.stringify(value));
    });
  });
  transaction();

  return getSettings();
}

export function resetSettings(): BrowserSettings {
  const db = getDatabase();
  db.prepare('DELETE FROM settings').run();
  return DEFAULT_SETTINGS as BrowserSettings;
}

export function getSetting<K extends keyof BrowserSettings>(key: K): BrowserSettings[K] {
  const db = getDatabase();
  const row = db.prepare('SELECT value FROM settings WHERE key = ?').get(key) as any;
  if (row) {
    try {
      return JSON.parse(row.value);
    } catch {
      return row.value;
    }
  }
  return DEFAULT_SETTINGS[key] as BrowserSettings[K];
}

// Site Permissions
export function getSitePermissions(hostname?: string): SitePermission[] {
  const db = getDatabase();
  if (hostname) {
    const rows = db.prepare('SELECT * FROM site_permissions WHERE hostname = ?').all(hostname) as any[];
    return rows.map(mapPermission);
  }
  const rows = db.prepare('SELECT * FROM site_permissions ORDER BY hostname').all() as any[];
  return rows.map(mapPermission);
}

export function setSitePermission(permission: SitePermission): void {
  const db = getDatabase();
  db.prepare(`
    INSERT OR REPLACE INTO site_permissions (id, hostname, permission, allowed, date_set)
    VALUES (?, ?, ?, ?, ?)
  `).run(permission.id, permission.hostname, permission.permission, permission.allowed ? 1 : 0, Date.now());
}

export function deleteSitePermission(id: string): void {
  const db = getDatabase();
  db.prepare('DELETE FROM site_permissions WHERE id = ?').run(id);
}

export function checkSitePermission(hostname: string, permission: string): boolean | null {
  const db = getDatabase();
  const row = db.prepare(
    'SELECT allowed FROM site_permissions WHERE hostname = ? AND permission = ?'
  ).get(hostname, permission) as any;
  return row ? !!row.allowed : null;
}

// Cookie Rules
export function getCookieRules(): CookieRule[] {
  const db = getDatabase();
  const rows = db.prepare('SELECT * FROM cookie_rules ORDER BY hostname').all() as any[];
  return rows.map(row => ({
    id: row.id,
    hostname: row.hostname,
    allowed: !!row.allowed,
  }));
}

export function setCookieRule(rule: CookieRule): void {
  const db = getDatabase();
  db.prepare('INSERT OR REPLACE INTO cookie_rules (id, hostname, allowed) VALUES (?, ?, ?)')
    .run(rule.id, rule.hostname, rule.allowed ? 1 : 0);
}

export function deleteCookieRule(id: string): void {
  const db = getDatabase();
  db.prepare('DELETE FROM cookie_rules WHERE id = ?').run(id);
}

export function checkCookieRule(hostname: string): boolean | null {
  const db = getDatabase();
  const row = db.prepare('SELECT allowed FROM cookie_rules WHERE hostname = ?').get(hostname) as any;
  return row ? !!row.allowed : null;
}

function mapPermission(row: any): SitePermission {
  return {
    id: row.id,
    hostname: row.hostname,
    permission: row.permission,
    allowed: !!row.allowed,
    dateSet: row.date_set,
  };
}
