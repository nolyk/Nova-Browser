import { v4 as uuidv4 } from 'uuid';
import { getDatabase } from './db';
import { HistoryEntry, FrequentSite } from '../../shared/types';

export function addHistoryEntry(url: string, title: string, favicon: string): HistoryEntry {
  const db = getDatabase();
  const existing = db.prepare('SELECT * FROM history WHERE url = ? ORDER BY visit_time DESC LIMIT 1').get(url) as any;

  if (existing) {
    const visitCount = existing.visit_count + 1;
    db.prepare('UPDATE history SET title = ?, favicon = ?, visit_time = ?, visit_count = ? WHERE id = ?')
      .run(title || existing.title, favicon || existing.favicon, Date.now(), visitCount, existing.id);

    // Update frequent sites
    db.prepare(`
      INSERT OR REPLACE INTO frequent_sites (url, title, favicon, visit_count, last_visit)
      VALUES (?, ?, ?, ?, ?)
    `).run(url, title || existing.title, favicon || existing.favicon, visitCount, Date.now());

    return {
      id: existing.id,
      url,
      title: title || existing.title,
      favicon: favicon || existing.favicon,
      visitTime: Date.now(),
      visitCount,
    };
  }

  const id = uuidv4();
  const now = Date.now();
  db.prepare('INSERT INTO history (id, url, title, favicon, visit_time, visit_count) VALUES (?, ?, ?, ?, ?, 1)')
    .run(id, url, title, favicon, now);

  db.prepare(`
    INSERT OR REPLACE INTO frequent_sites (url, title, favicon, visit_count, last_visit)
    VALUES (?, ?, ?, 1, ?)
  `).run(url, title, favicon, now);

  return { id, url, title, favicon, visitTime: now, visitCount: 1 };
}

export function getHistory(limit: number = 100, offset: number = 0, query?: string): HistoryEntry[] {
  const db = getDatabase();
  let sql = 'SELECT * FROM history';
  const params: any[] = [];

  if (query) {
    sql += ' WHERE title LIKE ? OR url LIKE ?';
    params.push(`%${query}%`, `%${query}%`);
  }

  sql += ' ORDER BY visit_time DESC LIMIT ? OFFSET ?';
  params.push(limit, offset);

  const rows = db.prepare(sql).all(...params) as any[];
  return rows.map(row => ({
    id: row.id,
    url: row.url,
    title: row.title,
    favicon: row.favicon,
    visitTime: row.visit_time,
    visitCount: row.visit_count,
  }));
}

export function searchHistory(query: string): HistoryEntry[] {
  return getHistory(50, 0, query);
}

export function deleteHistoryEntries(ids: string[]): void {
  const db = getDatabase();
  const placeholders = ids.map(() => '?').join(',');
  db.prepare(`DELETE FROM history WHERE id IN (${placeholders})`).run(...ids);
}

export function clearHistory(timeRange?: string): void {
  const db = getDatabase();
  if (!timeRange || timeRange === 'all') {
    db.prepare('DELETE FROM history').run();
    db.prepare('DELETE FROM frequent_sites').run();
    return;
  }

  const now = Date.now();
  let cutoff: number;
  switch (timeRange) {
    case 'hour': cutoff = now - 3600000; break;
    case 'day': cutoff = now - 86400000; break;
    case 'week': cutoff = now - 604800000; break;
    case 'month': cutoff = now - 2592000000; break;
    default: cutoff = 0;
  }

  db.prepare('DELETE FROM history WHERE visit_time >= ?').run(cutoff);
}

export function getFrequentSites(limit: number = 8): FrequentSite[] {
  const db = getDatabase();
  const rows = db.prepare(
    'SELECT * FROM frequent_sites ORDER BY visit_count DESC, last_visit DESC LIMIT ?'
  ).all(limit) as any[];

  return rows.map(row => ({
    url: row.url,
    title: row.title,
    favicon: row.favicon,
    visitCount: row.visit_count,
  }));
}

export function getHistoryForOmnibox(query: string, limit: number = 5): HistoryEntry[] {
  const db = getDatabase();
  const rows = db.prepare(
    'SELECT * FROM history WHERE title LIKE ? OR url LIKE ? ORDER BY visit_count DESC, visit_time DESC LIMIT ?'
  ).all(`%${query}%`, `%${query}%`, limit) as any[];

  return rows.map(row => ({
    id: row.id,
    url: row.url,
    title: row.title,
    favicon: row.favicon,
    visitTime: row.visit_time,
    visitCount: row.visit_count,
  }));
}
