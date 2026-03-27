import { getDatabase } from './database/db';
import { SessionData, BrowserWindow as BrowserWindowData } from '../shared/types';

export function saveSession(data: SessionData): void {
  const db = getDatabase();
  const json = JSON.stringify(data);
  db.prepare('INSERT INTO sessions (data, saved_at) VALUES (?, ?)').run(json, Date.now());

  // Keep only last 10 sessions
  db.prepare(`
    DELETE FROM sessions WHERE id NOT IN (
      SELECT id FROM sessions ORDER BY saved_at DESC LIMIT 10
    )
  `).run();
}

export function getLastSession(): SessionData | null {
  const db = getDatabase();
  const row = db.prepare('SELECT data FROM sessions ORDER BY saved_at DESC LIMIT 1').get() as any;
  if (!row) return null;
  try {
    return JSON.parse(row.data);
  } catch {
    return null;
  }
}

export function clearSessions(): void {
  const db = getDatabase();
  db.prepare('DELETE FROM sessions').run();
}

export function buildSessionData(windows: Map<number, BrowserWindowData>): SessionData {
  return {
    windows: Array.from(windows.values()),
    lastSaved: Date.now(),
  };
}
