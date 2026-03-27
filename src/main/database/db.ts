import Database from 'better-sqlite3';
import path from 'path';
import { app } from 'electron';
import { DB_NAME } from '../../shared/constants';

let db: Database.Database | null = null;

export function getDatabase(): Database.Database {
  if (!db) {
    const dbPath = path.join(app.getPath('userData'), DB_NAME);
    db = new Database(dbPath);
    db.pragma('journal_mode = WAL');
    db.pragma('foreign_keys = ON');
    initializeTables();
  }
  return db;
}

function initializeTables(): void {
  const database = db!;

  database.exec(`
    CREATE TABLE IF NOT EXISTS history (
      id TEXT PRIMARY KEY,
      url TEXT NOT NULL,
      title TEXT DEFAULT '',
      favicon TEXT DEFAULT '',
      visit_time INTEGER NOT NULL,
      visit_count INTEGER DEFAULT 1
    );

    CREATE INDEX IF NOT EXISTS idx_history_url ON history(url);
    CREATE INDEX IF NOT EXISTS idx_history_visit_time ON history(visit_time DESC);
    CREATE INDEX IF NOT EXISTS idx_history_title ON history(title);

    CREATE TABLE IF NOT EXISTS bookmarks (
      id TEXT PRIMARY KEY,
      title TEXT NOT NULL,
      url TEXT DEFAULT '',
      favicon TEXT DEFAULT '',
      parent_id TEXT,
      is_folder INTEGER DEFAULT 0,
      date_added INTEGER NOT NULL,
      date_modified INTEGER NOT NULL,
      sort_order INTEGER DEFAULT 0,
      FOREIGN KEY (parent_id) REFERENCES bookmarks(id) ON DELETE CASCADE
    );

    CREATE INDEX IF NOT EXISTS idx_bookmarks_parent ON bookmarks(parent_id);
    CREATE INDEX IF NOT EXISTS idx_bookmarks_url ON bookmarks(url);

    CREATE TABLE IF NOT EXISTS passwords (
      id TEXT PRIMARY KEY,
      url TEXT NOT NULL,
      hostname TEXT NOT NULL,
      username TEXT NOT NULL,
      password_encrypted TEXT NOT NULL,
      iv TEXT NOT NULL,
      date_created INTEGER NOT NULL,
      date_last_used INTEGER NOT NULL
    );

    CREATE INDEX IF NOT EXISTS idx_passwords_hostname ON passwords(hostname);

    CREATE TABLE IF NOT EXISTS autofill_addresses (
      id TEXT PRIMARY KEY,
      name TEXT DEFAULT '',
      street TEXT DEFAULT '',
      city TEXT DEFAULT '',
      state TEXT DEFAULT '',
      zip TEXT DEFAULT '',
      country TEXT DEFAULT '',
      phone TEXT DEFAULT '',
      email TEXT DEFAULT ''
    );

    CREATE TABLE IF NOT EXISTS autofill_cards (
      id TEXT PRIMARY KEY,
      cardholder_name TEXT DEFAULT '',
      card_number_encrypted TEXT NOT NULL,
      iv TEXT NOT NULL,
      expiry_month TEXT DEFAULT '',
      expiry_year TEXT DEFAULT '',
      date_created INTEGER NOT NULL
    );

    CREATE TABLE IF NOT EXISTS settings (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS site_permissions (
      id TEXT PRIMARY KEY,
      hostname TEXT NOT NULL,
      permission TEXT NOT NULL,
      allowed INTEGER NOT NULL,
      date_set INTEGER NOT NULL,
      UNIQUE(hostname, permission)
    );

    CREATE TABLE IF NOT EXISTS cookie_rules (
      id TEXT PRIMARY KEY,
      hostname TEXT NOT NULL UNIQUE,
      allowed INTEGER NOT NULL
    );

    CREATE TABLE IF NOT EXISTS downloads (
      id TEXT PRIMARY KEY,
      url TEXT NOT NULL,
      filename TEXT NOT NULL,
      save_path TEXT NOT NULL,
      total_bytes INTEGER DEFAULT 0,
      received_bytes INTEGER DEFAULT 0,
      state TEXT DEFAULT 'progressing',
      start_time INTEGER NOT NULL,
      end_time INTEGER,
      mime_type TEXT DEFAULT '',
      is_dangerous INTEGER DEFAULT 0
    );

    CREATE INDEX IF NOT EXISTS idx_downloads_start_time ON downloads(start_time DESC);

    CREATE TABLE IF NOT EXISTS sessions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      data TEXT NOT NULL,
      saved_at INTEGER NOT NULL
    );

    CREATE TABLE IF NOT EXISTS frequent_sites (
      url TEXT PRIMARY KEY,
      title TEXT DEFAULT '',
      favicon TEXT DEFAULT '',
      visit_count INTEGER DEFAULT 0,
      last_visit INTEGER NOT NULL
    );
  `);

  // Initialize default bookmark folders
  const rootExists = database.prepare('SELECT id FROM bookmarks WHERE id = ?').get('root');
  if (!rootExists) {
    const now = Date.now();
    database.prepare(`
      INSERT INTO bookmarks (id, title, url, parent_id, is_folder, date_added, date_modified, sort_order)
      VALUES (?, ?, '', NULL, 1, ?, ?, 0)
    `).run('root', 'Bookmarks', now, now);

    database.prepare(`
      INSERT INTO bookmarks (id, title, url, parent_id, is_folder, date_added, date_modified, sort_order)
      VALUES (?, ?, '', 'root', 1, ?, ?, 0)
    `).run('bookmarks-bar', 'Bookmarks Bar', now, now);

    database.prepare(`
      INSERT INTO bookmarks (id, title, url, parent_id, is_folder, date_added, date_modified, sort_order)
      VALUES (?, ?, '', 'root', 1, ?, ?, 1)
    `).run('other-bookmarks', 'Other Bookmarks', now, now);
  }
}

export function closeDatabase(): void {
  if (db) {
    db.close();
    db = null;
  }
}
