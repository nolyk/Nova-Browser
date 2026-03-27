import { v4 as uuidv4 } from 'uuid';
import crypto from 'crypto';
import { getDatabase } from './db';
import { SavedPassword } from '../../shared/types';

const ENCRYPTION_KEY = getOrCreateEncryptionKey();

function getOrCreateEncryptionKey(): Buffer {
  const keyPath = require('path').join(require('electron').app.getPath('userData'), '.nova_key');
  const fs = require('fs');
  try {
    if (fs.existsSync(keyPath)) {
      return Buffer.from(fs.readFileSync(keyPath, 'utf8'), 'hex');
    }
  } catch {}
  const key = crypto.randomBytes(32);
  try {
    fs.writeFileSync(keyPath, key.toString('hex'), { mode: 0o600 });
  } catch {}
  return key;
}

function encrypt(text: string): { encrypted: string; iv: string } {
  const iv = crypto.randomBytes(16);
  const cipher = crypto.createCipheriv('aes-256-cbc', ENCRYPTION_KEY, iv);
  let encrypted = cipher.update(text, 'utf8', 'hex');
  encrypted += cipher.final('hex');
  return { encrypted, iv: iv.toString('hex') };
}

function decrypt(encrypted: string, ivHex: string): string {
  const iv = Buffer.from(ivHex, 'hex');
  const decipher = crypto.createDecipheriv('aes-256-cbc', ENCRYPTION_KEY, iv);
  let decrypted = decipher.update(encrypted, 'hex', 'utf8');
  decrypted += decipher.final('utf8');
  return decrypted;
}

export function getAllPasswords(): SavedPassword[] {
  const db = getDatabase();
  const rows = db.prepare('SELECT * FROM passwords ORDER BY date_last_used DESC').all() as any[];
  return rows.map(row => ({
    id: row.id,
    url: row.url,
    hostname: row.hostname,
    username: row.username,
    password: decrypt(row.password_encrypted, row.iv),
    dateCreated: row.date_created,
    dateLastUsed: row.date_last_used,
  }));
}

export function addPassword(url: string, username: string, password: string): SavedPassword {
  const db = getDatabase();
  const id = uuidv4();
  const now = Date.now();
  const hostname = extractHostname(url);
  const { encrypted, iv } = encrypt(password);

  // Check if already exists for this hostname + username
  const existing = db.prepare(
    'SELECT id FROM passwords WHERE hostname = ? AND username = ?'
  ).get(hostname, username) as any;

  if (existing) {
    db.prepare(
      'UPDATE passwords SET password_encrypted = ?, iv = ?, date_last_used = ?, url = ? WHERE id = ?'
    ).run(encrypted, iv, now, url, existing.id);
    return { id: existing.id, url, hostname, username, password, dateCreated: now, dateLastUsed: now };
  }

  db.prepare(`
    INSERT INTO passwords (id, url, hostname, username, password_encrypted, iv, date_created, date_last_used)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `).run(id, url, hostname, username, encrypted, iv, now, now);

  return { id, url, hostname, username, password, dateCreated: now, dateLastUsed: now };
}

export function updatePassword(id: string, updates: { username?: string; password?: string }): void {
  const db = getDatabase();
  const fields: string[] = [];
  const values: any[] = [];

  if (updates.username !== undefined) {
    fields.push('username = ?');
    values.push(updates.username);
  }
  if (updates.password !== undefined) {
    const { encrypted, iv } = encrypt(updates.password);
    fields.push('password_encrypted = ?');
    fields.push('iv = ?');
    values.push(encrypted);
    values.push(iv);
  }

  fields.push('date_last_used = ?');
  values.push(Date.now());
  values.push(id);

  db.prepare(`UPDATE passwords SET ${fields.join(', ')} WHERE id = ?`).run(...values);
}

export function deletePassword(id: string): void {
  const db = getDatabase();
  db.prepare('DELETE FROM passwords WHERE id = ?').run(id);
}

export function getPasswordForSite(hostname: string): SavedPassword[] {
  const db = getDatabase();
  const rows = db.prepare(
    'SELECT * FROM passwords WHERE hostname = ? ORDER BY date_last_used DESC'
  ).all(hostname) as any[];
  return rows.map(row => ({
    id: row.id,
    url: row.url,
    hostname: row.hostname,
    username: row.username,
    password: decrypt(row.password_encrypted, row.iv),
    dateCreated: row.date_created,
    dateLastUsed: row.date_last_used,
  }));
}

export function generateStrongPassword(length: number = 20): string {
  const uppercase = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
  const lowercase = 'abcdefghijklmnopqrstuvwxyz';
  const numbers = '0123456789';
  const symbols = '!@#$%^&*()_+-=[]{}|;:,.<>?';
  const all = uppercase + lowercase + numbers + symbols;

  let password = '';
  password += uppercase[crypto.randomInt(uppercase.length)];
  password += lowercase[crypto.randomInt(lowercase.length)];
  password += numbers[crypto.randomInt(numbers.length)];
  password += symbols[crypto.randomInt(symbols.length)];

  for (let i = 4; i < length; i++) {
    password += all[crypto.randomInt(all.length)];
  }

  // Shuffle
  const arr = password.split('');
  for (let i = arr.length - 1; i > 0; i--) {
    const j = crypto.randomInt(i + 1);
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }

  return arr.join('');
}

function extractHostname(url: string): string {
  try {
    const u = new URL(url);
    return u.hostname;
  } catch {
    return url;
  }
}

export function clearAllPasswords(): void {
  const db = getDatabase();
  db.prepare('DELETE FROM passwords').run();
}
