import { v4 as uuidv4 } from 'uuid';
import { getDatabase } from './db';
import { Bookmark } from '../../shared/types';
import { BOOKMARK_BAR_ID, BOOKMARK_OTHER_ID } from '../../shared/constants';

export function getAllBookmarks(): Bookmark[] {
  const db = getDatabase();
  const rows = db.prepare('SELECT * FROM bookmarks ORDER BY sort_order ASC').all() as any[];
  return rows.map(mapRow);
}

export function getBookmarkTree(): Bookmark[] {
  const all = getAllBookmarks();
  const map = new Map<string, Bookmark>();
  all.forEach(b => {
    b.children = [];
    map.set(b.id, b);
  });

  const roots: Bookmark[] = [];
  all.forEach(b => {
    if (b.parentId && map.has(b.parentId)) {
      map.get(b.parentId)!.children!.push(b);
    } else if (!b.parentId) {
      roots.push(b);
    }
  });

  return roots;
}

export function getBookmarksBarItems(): Bookmark[] {
  const db = getDatabase();
  const rows = db.prepare(
    'SELECT * FROM bookmarks WHERE parent_id = ? ORDER BY sort_order ASC'
  ).all(BOOKMARK_BAR_ID) as any[];
  return rows.map(mapRow);
}

export function addBookmark(title: string, url: string, parentId: string | null, favicon: string = '', isFolder: boolean = false): Bookmark {
  const db = getDatabase();
  const id = uuidv4();
  const now = Date.now();
  const effectiveParentId = parentId || BOOKMARK_OTHER_ID;

  const maxOrder = db.prepare(
    'SELECT MAX(sort_order) as max_order FROM bookmarks WHERE parent_id = ?'
  ).get(effectiveParentId) as any;
  const sortOrder = (maxOrder?.max_order ?? -1) + 1;

  db.prepare(`
    INSERT INTO bookmarks (id, title, url, favicon, parent_id, is_folder, date_added, date_modified, sort_order)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(id, title, url, favicon, effectiveParentId, isFolder ? 1 : 0, now, now, sortOrder);

  return { id, title, url, favicon, parentId: effectiveParentId, isFolder, dateAdded: now, dateModified: now, sortOrder, children: [] };
}

export function updateBookmark(id: string, updates: { title?: string; url?: string; parentId?: string; favicon?: string }): void {
  const db = getDatabase();
  const fields: string[] = [];
  const values: any[] = [];

  if (updates.title !== undefined) { fields.push('title = ?'); values.push(updates.title); }
  if (updates.url !== undefined) { fields.push('url = ?'); values.push(updates.url); }
  if (updates.parentId !== undefined) { fields.push('parent_id = ?'); values.push(updates.parentId); }
  if (updates.favicon !== undefined) { fields.push('favicon = ?'); values.push(updates.favicon); }

  fields.push('date_modified = ?');
  values.push(Date.now());
  values.push(id);

  db.prepare(`UPDATE bookmarks SET ${fields.join(', ')} WHERE id = ?`).run(...values);
}

export function deleteBookmark(id: string): void {
  const db = getDatabase();
  // Recursively delete children
  const children = db.prepare('SELECT id FROM bookmarks WHERE parent_id = ?').all(id) as any[];
  children.forEach(child => deleteBookmark(child.id));
  db.prepare('DELETE FROM bookmarks WHERE id = ?').run(id);
}

export function moveBookmark(id: string, newParentId: string, sortOrder: number): void {
  const db = getDatabase();
  db.prepare('UPDATE bookmarks SET parent_id = ?, sort_order = ?, date_modified = ? WHERE id = ?')
    .run(newParentId, sortOrder, Date.now(), id);
}

export function searchBookmarks(query: string): Bookmark[] {
  const db = getDatabase();
  const rows = db.prepare(
    'SELECT * FROM bookmarks WHERE (title LIKE ? OR url LIKE ?) AND is_folder = 0 ORDER BY date_modified DESC LIMIT 50'
  ).all(`%${query}%`, `%${query}%`) as any[];
  return rows.map(mapRow);
}

export function isUrlBookmarked(url: string): Bookmark | null {
  const db = getDatabase();
  const row = db.prepare('SELECT * FROM bookmarks WHERE url = ? LIMIT 1').get(url) as any;
  return row ? mapRow(row) : null;
}

export function getBookmarksForOmnibox(query: string, limit: number = 5): Bookmark[] {
  const db = getDatabase();
  const rows = db.prepare(
    'SELECT * FROM bookmarks WHERE (title LIKE ? OR url LIKE ?) AND is_folder = 0 ORDER BY date_modified DESC LIMIT ?'
  ).all(`%${query}%`, `%${query}%`, limit) as any[];
  return rows.map(mapRow);
}

export function importBookmarksFromHtml(html: string): number {
  const bookmarks = parseBookmarkHtml(html);
  let count = 0;
  const importFolder = addBookmark('Imported Bookmarks', '', BOOKMARK_OTHER_ID, '', true);

  function importRecursive(items: ParsedBookmark[], parentId: string): void {
    items.forEach(item => {
      if (item.isFolder) {
        const folder = addBookmark(item.title, '', parentId, '', true);
        if (item.children) {
          importRecursive(item.children, folder.id);
        }
      } else {
        addBookmark(item.title, item.url, parentId, item.favicon || '');
        count++;
      }
    });
  }

  importRecursive(bookmarks, importFolder.id);
  return count;
}

interface ParsedBookmark {
  title: string;
  url: string;
  favicon?: string;
  isFolder: boolean;
  children?: ParsedBookmark[];
}

function parseBookmarkHtml(html: string): ParsedBookmark[] {
  const bookmarks: ParsedBookmark[] = [];
  const linkRegex = /<A[^>]*HREF="([^"]*)"[^>]*(?:ICON="([^"]*)")?[^>]*>(.*?)<\/A>/gi;
  const folderRegex = /<H3[^>]*>(.*?)<\/H3>/gi;
  const dlStartRegex = /<DL>/gi;
  const dlEndRegex = /<\/DL>/gi;

  let match;
  while ((match = linkRegex.exec(html)) !== null) {
    bookmarks.push({
      title: match[3].replace(/<[^>]*>/g, '').trim(),
      url: match[1],
      favicon: match[2] || '',
      isFolder: false,
    });
  }

  return bookmarks;
}

export function exportBookmarksToHtml(): string {
  const tree = getBookmarkTree();
  let html = `<!DOCTYPE NETSCAPE-Bookmark-file-1>
<!-- This is an automatically generated file. -->
<META HTTP-EQUIV="Content-Type" CONTENT="text/html; charset=UTF-8">
<TITLE>Bookmarks</TITLE>
<H1>Bookmarks</H1>
<DL><p>\n`;

  function renderBookmark(bookmark: Bookmark, indent: string): string {
    if (bookmark.isFolder) {
      let result = `${indent}<DT><H3>${escapeHtml(bookmark.title)}</H3>\n${indent}<DL><p>\n`;
      if (bookmark.children) {
        bookmark.children.forEach(child => {
          result += renderBookmark(child, indent + '    ');
        });
      }
      result += `${indent}</DL><p>\n`;
      return result;
    }
    return `${indent}<DT><A HREF="${escapeHtml(bookmark.url)}">${escapeHtml(bookmark.title)}</A>\n`;
  }

  tree.forEach(root => {
    if (root.children) {
      root.children.forEach(child => {
        html += renderBookmark(child, '    ');
      });
    }
  });

  html += '</DL><p>';
  return html;
}

function escapeHtml(str: string): string {
  return str.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

function mapRow(row: any): Bookmark {
  return {
    id: row.id,
    title: row.title,
    url: row.url || '',
    favicon: row.favicon || '',
    parentId: row.parent_id,
    isFolder: !!row.is_folder,
    dateAdded: row.date_added,
    dateModified: row.date_modified,
    sortOrder: row.sort_order,
    children: [],
  };
}
