import { BrowserWindow, DownloadItem as ElectronDownloadItem, ipcMain, shell } from 'electron';
import path from 'path';
import { v4 as uuidv4 } from 'uuid';
import { getDatabase } from './database/db';
import { DownloadItem, DownloadState } from '../shared/types';
import { IPC, DANGEROUS_FILE_EXTENSIONS } from '../shared/constants';
import { getSetting } from './database/settings';

const activeDownloads = new Map<string, ElectronDownloadItem>();
const downloadItems = new Map<string, DownloadItem>();

export function setupDownloadManager(win: BrowserWindow): void {
  win.webContents.session.on('will-download', (_event, item, _webContents) => {
    const id = uuidv4();
    const filename = item.getFilename();
    const ext = path.extname(filename).toLowerCase();
    const isDangerous = DANGEROUS_FILE_EXTENSIONS.includes(ext);
    const defaultPath = getSetting('defaultDownloadPath') || require('electron').app.getPath('downloads');
    const askBefore = getSetting('askBeforeDownloading');

    if (askBefore) {
      const savePath = require('electron').dialog.showSaveDialogSync(win, {
        defaultPath: path.join(defaultPath, filename),
      });
      if (!savePath) {
        item.cancel();
        return;
      }
      item.setSavePath(savePath);
    } else {
      item.setSavePath(path.join(defaultPath, filename));
    }

    const downloadItem: DownloadItem = {
      id,
      url: item.getURL(),
      filename,
      savePath: item.getSavePath(),
      totalBytes: item.getTotalBytes(),
      receivedBytes: 0,
      state: 'progressing',
      startTime: Date.now(),
      endTime: null,
      speed: 0,
      paused: false,
      canResume: item.canResume(),
      mimeType: item.getMimeType(),
      isDangerous,
    };

    activeDownloads.set(id, item);
    downloadItems.set(id, downloadItem);

    // Save to DB
    saveDownloadToDb(downloadItem);

    // Notify renderer
    win.webContents.send(IPC.DOWNLOADS_NEW, downloadItem);

    let lastReceivedBytes = 0;
    let lastTime = Date.now();

    item.on('updated', (_event, state) => {
      const now = Date.now();
      const received = item.getReceivedBytes();
      const timeDiff = (now - lastTime) / 1000;
      const speed = timeDiff > 0 ? (received - lastReceivedBytes) / timeDiff : 0;

      downloadItem.receivedBytes = received;
      downloadItem.totalBytes = item.getTotalBytes();
      downloadItem.speed = speed;
      downloadItem.paused = state === 'interrupted';
      downloadItem.canResume = item.canResume();
      downloadItem.state = state === 'interrupted' ? 'paused' : 'progressing';

      lastReceivedBytes = received;
      lastTime = now;

      updateDownloadInDb(downloadItem);
      win.webContents.send(IPC.DOWNLOADS_UPDATED, downloadItem);
    });

    item.once('done', (_event, state) => {
      downloadItem.endTime = Date.now();
      downloadItem.receivedBytes = item.getReceivedBytes();

      if (state === 'completed') {
        downloadItem.state = 'completed';
      } else if (state === 'cancelled') {
        downloadItem.state = 'cancelled';
      } else {
        downloadItem.state = 'failed';
      }

      updateDownloadInDb(downloadItem);
      win.webContents.send(IPC.DOWNLOADS_UPDATED, downloadItem);
      activeDownloads.delete(id);
    });
  });
}

export function pauseDownload(id: string): boolean {
  const item = activeDownloads.get(id);
  if (item) {
    item.pause();
    const dl = downloadItems.get(id);
    if (dl) {
      dl.paused = true;
      dl.state = 'paused';
      updateDownloadInDb(dl);
    }
    return true;
  }
  return false;
}

export function resumeDownload(id: string): boolean {
  const item = activeDownloads.get(id);
  if (item && item.canResume()) {
    item.resume();
    const dl = downloadItems.get(id);
    if (dl) {
      dl.paused = false;
      dl.state = 'progressing';
      updateDownloadInDb(dl);
    }
    return true;
  }
  return false;
}

export function cancelDownload(id: string): boolean {
  const item = activeDownloads.get(id);
  if (item) {
    item.cancel();
    const dl = downloadItems.get(id);
    if (dl) {
      dl.state = 'cancelled';
      dl.endTime = Date.now();
      updateDownloadInDb(dl);
    }
    activeDownloads.delete(id);
    return true;
  }
  return false;
}

export function openDownloadFile(id: string): boolean {
  const dl = downloadItems.get(id) || getDownloadFromDb(id);
  if (dl && dl.state === 'completed') {
    shell.openPath(dl.savePath);
    return true;
  }
  return false;
}

export function openDownloadFolder(id: string): boolean {
  const dl = downloadItems.get(id) || getDownloadFromDb(id);
  if (dl) {
    shell.showItemInFolder(dl.savePath);
    return true;
  }
  return false;
}

export function getAllDownloads(): DownloadItem[] {
  const db = getDatabase();
  const rows = db.prepare('SELECT * FROM downloads ORDER BY start_time DESC').all() as any[];
  return rows.map(mapDownloadRow);
}

export function clearDownloadHistory(): void {
  const db = getDatabase();
  db.prepare("DELETE FROM downloads WHERE state != 'progressing'").run();
  for (const [id, dl] of downloadItems.entries()) {
    if (dl.state !== 'progressing') {
      downloadItems.delete(id);
    }
  }
}

function saveDownloadToDb(dl: DownloadItem): void {
  const db = getDatabase();
  db.prepare(`
    INSERT INTO downloads (id, url, filename, save_path, total_bytes, received_bytes, state, start_time, end_time, mime_type, is_dangerous)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(dl.id, dl.url, dl.filename, dl.savePath, dl.totalBytes, dl.receivedBytes, dl.state, dl.startTime, dl.endTime, dl.mimeType, dl.isDangerous ? 1 : 0);
}

function updateDownloadInDb(dl: DownloadItem): void {
  const db = getDatabase();
  db.prepare(`
    UPDATE downloads SET received_bytes = ?, total_bytes = ?, state = ?, end_time = ? WHERE id = ?
  `).run(dl.receivedBytes, dl.totalBytes, dl.state, dl.endTime, dl.id);
}

function getDownloadFromDb(id: string): DownloadItem | null {
  const db = getDatabase();
  const row = db.prepare('SELECT * FROM downloads WHERE id = ?').get(id) as any;
  return row ? mapDownloadRow(row) : null;
}

function mapDownloadRow(row: any): DownloadItem {
  return {
    id: row.id,
    url: row.url,
    filename: row.filename,
    savePath: row.save_path,
    totalBytes: row.total_bytes,
    receivedBytes: row.received_bytes,
    state: row.state as DownloadState,
    startTime: row.start_time,
    endTime: row.end_time,
    speed: 0,
    paused: row.state === 'paused',
    canResume: false,
    mimeType: row.mime_type,
    isDangerous: !!row.is_dangerous,
  };
}

export function setupDownloadIpc(): void {
  ipcMain.handle(IPC.DOWNLOADS_GET_ALL, () => getAllDownloads());
  ipcMain.handle(IPC.DOWNLOADS_PAUSE, (_e, { id }) => pauseDownload(id));
  ipcMain.handle(IPC.DOWNLOADS_RESUME, (_e, { id }) => resumeDownload(id));
  ipcMain.handle(IPC.DOWNLOADS_CANCEL, (_e, { id }) => cancelDownload(id));
  ipcMain.handle(IPC.DOWNLOADS_OPEN_FILE, (_e, { id }) => openDownloadFile(id));
  ipcMain.handle(IPC.DOWNLOADS_OPEN_FOLDER, (_e, { id }) => openDownloadFolder(id));
  ipcMain.handle(IPC.DOWNLOADS_CLEAR, () => clearDownloadHistory());
}
