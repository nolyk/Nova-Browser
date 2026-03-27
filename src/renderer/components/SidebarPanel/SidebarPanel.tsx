import React, { useState, useCallback, useRef, useEffect } from 'react';
import { useSidebarStore, SidebarAppId, Note } from '../../store/sidebarStore';
import { useBrowserStore } from '../../store/browserStore';
import { isInternalPage } from '../../utils/url';
import './SidebarPanel.css';
import { AiAssistant } from './apps/AiAssistant';

// ============================================================
// Icon components (inline SVG from output-update)
// ============================================================
const Icons = {
  bookmarks: <svg viewBox="0 0 20 20"><path d="M5 3a2 2 0 0 1 2-2h6a2 2 0 0 1 2 2v16l-5-3-5 3V3z" fill="none" stroke="currentColor" strokeWidth="1.5"/></svg>,
  history: <svg viewBox="0 0 20 20"><circle cx="10" cy="10" r="8" fill="none" stroke="currentColor" strokeWidth="1.5"/><path d="M10 5v5l3 3" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/></svg>,
  downloads: <svg viewBox="0 0 20 20"><path d="M10 3v10m0 0l-3-3m3 3l3-3M4 15v2h12v-2" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" fill="none"/></svg>,
  notes: <svg viewBox="0 0 20 20"><rect x="3" y="2" width="14" height="16" rx="2" fill="none" stroke="currentColor" strokeWidth="1.5"/><path d="M7 6h6M7 10h6M7 14h3" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round"/></svg>,
  calculator: <svg viewBox="0 0 20 20"><rect x="3" y="1" width="14" height="18" rx="2" fill="none" stroke="currentColor" strokeWidth="1.5"/><rect x="5" y="3" width="10" height="4" rx="1" fill="none" stroke="currentColor" strokeWidth="1.2"/><circle cx="6.5" cy="11" r="1" fill="currentColor"/><circle cx="10" cy="11" r="1" fill="currentColor"/><circle cx="13.5" cy="11" r="1" fill="currentColor"/><circle cx="6.5" cy="15" r="1" fill="currentColor"/><circle cx="10" cy="15" r="1" fill="currentColor"/><circle cx="13.5" cy="15" r="1" fill="currentColor"/></svg>,
  translator: <svg viewBox="0 0 20 20"><path d="M2 4h9M6.5 2v2M4 4c.5 3 2 5.5 4.5 7M9 4c-.5 3-2 5.5-4.5 7" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" fill="none"/><path d="M11 19l2.5-7L16 19M11.8 17h4.4" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" fill="none"/></svg>,
  readlater: <svg viewBox="0 0 20 20"><path d="M3 4a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v14l-3-2-2 2-2-2-2 2-2-2-3 2V4z" fill="none" stroke="currentColor" strokeWidth="1.5"/></svg>,
  webpanel: <svg viewBox="0 0 20 20"><rect x="2" y="2" width="16" height="16" rx="2" fill="none" stroke="currentColor" strokeWidth="1.5"/><path d="M7 2v16" stroke="currentColor" strokeWidth="1.3"/><circle cx="13" cy="10" r="3" fill="none" stroke="currentColor" strokeWidth="1.2"/></svg>,
  settings: <svg viewBox="0 0 20 20"><circle cx="10" cy="10" r="3" fill="none" stroke="currentColor" strokeWidth="1.5"/><path d="M10 1v3M10 16v3M1 10h3M16 10h3M3.9 3.9l2.1 2.1M13.9 13.9l2.1 2.1M3.9 16.1l2.1-2.1M13.9 6.1l2.1-2.1" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round"/></svg>,
  collapse: <svg viewBox="0 0 20 20"><path d="M12 4l-5 6 5 6" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" fill="none"/></svg>,
  expand: <svg viewBox="0 0 20 20"><path d="M8 4l5 6-5 6" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" fill="none"/></svg>,
  close: <svg viewBox="0 0 20 20"><path d="M5 5l10 10M15 5L5 15" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/></svg>,
  plus: <svg viewBox="0 0 20 20"><path d="M10 4v12M4 10h12" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/></svg>,
  trash: <svg viewBox="0 0 20 20"><path d="M5 6h10l-1 12H6L5 6zM8 6V4h4v2M3 6h14" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" fill="none"/></svg>,
  back: <svg viewBox="0 0 20 20"><path d="M12 4l-5 6 5 6" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" fill="none"/></svg>,
};

const APP_META: Record<string, { label: string; icon: React.ReactNode }> = {
  bookmarks: { label: 'Bookmarks', icon: Icons.bookmarks },
  history: { label: 'History', icon: Icons.history },
  downloads: { label: 'Downloads', icon: Icons.downloads },
  notes: { label: 'Notes', icon: Icons.notes },
  calculator: { label: 'Calculator', icon: Icons.calculator },
  translator: { label: 'Translator', icon: Icons.translator },
  readlater: { label: 'Read Later', icon: Icons.readlater },
  ai: { label: 'AI Assistant', icon: <svg viewBox="0 0 20 20"><path d="M10 2l2 4 4.5.7-3.3 3.1.8 4.5L10 12l-4 2.3.8-4.5L3.5 6.7 8 6l2-4z" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinejoin="round"/></svg> },
};

const DEFAULT_APPS: SidebarAppId[] = ['bookmarks', 'history', 'downloads', 'notes', 'calculator', 'translator', 'readlater', 'ai'];

// ============================================================
// Bookmarks Sidebar App
// ============================================================
const BookmarksSidebarApp: React.FC = () => {
  const [bookmarks, setBookmarks] = useState<any[]>([]);
  const [search, setSearch] = useState('');

  useEffect(() => {
    if (window.electronAPI) {
      window.electronAPI.bookmarksGetAll().then((data: any[]) => setBookmarks(data || [])).catch(() => {});
    }
  }, []);

  const flatBookmarks = React.useMemo(() => {
    const flat: any[] = [];
    const walk = (items: any[]) => {
      for (const item of items) {
        if (!item.isFolder) flat.push(item);
        if (item.children) walk(item.children);
      }
    };
    walk(bookmarks);
    return flat;
  }, [bookmarks]);

  const filtered = search
    ? flatBookmarks.filter(b => b.title?.toLowerCase().includes(search.toLowerCase()) || b.url?.toLowerCase().includes(search.toLowerCase()))
    : flatBookmarks;

  const navigate = (url: string) => {
    const store = useBrowserStore.getState();
    if (store.activeTabId) {
      store.updateTab(store.activeTabId, { url, isLoading: true });
      setTimeout(() => document.dispatchEvent(new CustomEvent('nova:navigate', { detail: { url } })), 50);
    }
  };

  return (
    <>
      <div className="sidebar-search">
        <input placeholder="Search bookmarks..." value={search} onChange={e => setSearch(e.target.value)} />
      </div>
      <div className="sidebar-body">
        {filtered.length === 0 ? (
          <div className="sidebar-empty">
            {Icons.bookmarks}
            <span className="sidebar-empty-text">No bookmarks found</span>
          </div>
        ) : filtered.map(b => (
          <button key={b.id} className="sidebar-list-item" onClick={() => navigate(b.url)}>
            <img className="sidebar-list-item-favicon" src={b.favicon || `https://www.google.com/s2/favicons?domain=${new URL(b.url || 'about:blank').hostname}&sz=16`} alt="" onError={e => (e.currentTarget.style.display = 'none')} />
            <div className="sidebar-list-item-text">
              <div className="sidebar-list-item-title">{b.title || b.url}</div>
              <div className="sidebar-list-item-subtitle">{b.url}</div>
            </div>
          </button>
        ))}
      </div>
    </>
  );
};

// ============================================================
// History Sidebar App
// ============================================================
const HistorySidebarApp: React.FC = () => {
  const [entries, setEntries] = useState<any[]>([]);
  const [search, setSearch] = useState('');

  useEffect(() => {
    if (window.electronAPI) {
      window.electronAPI.historyGet({ limit: 200 }).then((data: any[]) => setEntries(data || [])).catch(() => {});
    }
  }, []);

  const filtered = search
    ? entries.filter(e => e.title?.toLowerCase().includes(search.toLowerCase()) || e.url?.toLowerCase().includes(search.toLowerCase()))
    : entries;

  const grouped = React.useMemo(() => {
    const groups: Record<string, any[]> = {};
    for (const entry of filtered) {
      const date = new Date(entry.visitTime || Date.now()).toLocaleDateString();
      if (!groups[date]) groups[date] = [];
      groups[date].push(entry);
    }
    return groups;
  }, [filtered]);

  const navigate = (url: string) => {
    const store = useBrowserStore.getState();
    if (store.activeTabId) {
      store.updateTab(store.activeTabId, { url, isLoading: true });
      setTimeout(() => document.dispatchEvent(new CustomEvent('nova:navigate', { detail: { url } })), 50);
    }
  };

  return (
    <>
      <div className="sidebar-search">
        <input placeholder="Search history..." value={search} onChange={e => setSearch(e.target.value)} />
      </div>
      <div className="sidebar-body">
        {Object.keys(grouped).length === 0 ? (
          <div className="sidebar-empty">{Icons.history}<span className="sidebar-empty-text">No history</span></div>
        ) : Object.entries(grouped).map(([date, items]) => (
          <div key={date}>
            <div className="sidebar-date-group">{date}</div>
            {items.map((e: any) => (
              <button key={e.id} className="sidebar-list-item" onClick={() => navigate(e.url)}>
                <img className="sidebar-list-item-favicon" src={e.favicon || `https://www.google.com/s2/favicons?domain=${new URL(e.url || 'about:blank').hostname}&sz=16`} alt="" onError={ev => (ev.currentTarget.style.display = 'none')} />
                <div className="sidebar-list-item-text">
                  <div className="sidebar-list-item-title">{e.title || e.url}</div>
                  <div className="sidebar-list-item-subtitle">{new Date(e.visitTime).toLocaleTimeString()}</div>
                </div>
              </button>
            ))}
          </div>
        ))}
      </div>
    </>
  );
};

// ============================================================
// Downloads Sidebar App
// ============================================================
const DownloadsSidebarApp: React.FC = () => {
  const downloads = useBrowserStore(s => s.downloads);

  const openFile = (id: string) => { window.electronAPI?.downloadsOpenFile(id); };
  const openFolder = (id: string) => { window.electronAPI?.downloadsOpenFolder(id); };

  return (
    <div className="sidebar-body">
      {downloads.length === 0 ? (
        <div className="sidebar-empty">{Icons.downloads}<span className="sidebar-empty-text">No downloads</span></div>
      ) : downloads.map(dl => (
        <div key={dl.id} className="sidebar-list-item">
          <div className="sidebar-list-item-text">
            <div className="sidebar-list-item-title">{dl.filename}</div>
            <div className="sidebar-list-item-subtitle">
              {dl.state === 'completed' ? 'Completed' : dl.state === 'progressing'
                ? `${dl.totalBytes > 0 ? Math.round(dl.receivedBytes / dl.totalBytes * 100) : 0}%`
                : dl.state}
            </div>
          </div>
          {dl.state === 'completed' && (
            <>
              <button className="sidebar-list-item-action" onClick={() => openFile(dl.id)} title="Open file" style={{opacity:1}}>
                <svg viewBox="0 0 16 16" width="14" height="14"><path d="M2 14h12M8 2v9m0 0l-3-3m3 3l3-3" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" fill="none"/></svg>
              </button>
              <button className="sidebar-list-item-action" onClick={() => openFolder(dl.id)} title="Show in folder" style={{opacity:1}}>
                <svg viewBox="0 0 16 16" width="14" height="14"><path d="M2 4l2-2h3l1 2h6v10H2V4z" fill="none" stroke="currentColor" strokeWidth="1.3"/></svg>
              </button>
            </>
          )}
        </div>
      ))}
    </div>
  );
};

// ============================================================
// Notes Sidebar App
// ============================================================
const NotesSidebarApp: React.FC = () => {
  const { notes, addNote, updateNote, deleteNote } = useSidebarStore();
  const [activeNoteId, setActiveNoteId] = useState<string | null>(null);
  const activeNote = notes.find(n => n.id === activeNoteId);
  const saveTimerRef = useRef<NodeJS.Timeout | null>(null);

  const handleContentChange = (content: string) => {
    if (!activeNoteId) return;
    if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
    saveTimerRef.current = setTimeout(() => updateNote(activeNoteId, { content }), 300);
  };

  const handleTitleChange = (title: string) => {
    if (!activeNoteId) return;
    updateNote(activeNoteId, { title });
  };

  if (activeNote) {
    return (
      <div className="notes-editor" style={{ display: 'flex', flexDirection: 'column', flex: 1 }}>
        <div style={{ display: 'flex', alignItems: 'center', borderBottom: '1px solid var(--border-color)' }}>
          <button className="sidebar-header-close" onClick={() => setActiveNoteId(null)} style={{ margin: '4px' }}>
            {Icons.back}
          </button>
          <input
            className="notes-editor-title"
            value={activeNote.title}
            onChange={e => handleTitleChange(e.target.value)}
            style={{ flex: 1 }}
          />
          <button className="sidebar-header-close" onClick={() => { deleteNote(activeNote.id); setActiveNoteId(null); }} title="Delete note" style={{ margin: '4px' }}>
            {Icons.trash}
          </button>
        </div>
        <textarea
          className="notes-editor-content"
          defaultValue={activeNote.content}
          onChange={e => handleContentChange(e.target.value)}
          placeholder="Start writing..."
        />
      </div>
    );
  }

  return (
    <div className="sidebar-body">
      <button className="notes-add-btn" onClick={() => { const id = addNote(); setActiveNoteId(id); }}>
        {Icons.plus} <span>New note</span>
      </button>
      {notes.length === 0 ? (
        <div className="sidebar-empty">{Icons.notes}<span className="sidebar-empty-text">No notes yet</span></div>
      ) : notes.map(n => (
        <button key={n.id} className="sidebar-list-item" onClick={() => setActiveNoteId(n.id)}>
          <div className="sidebar-list-item-text">
            <div className="sidebar-list-item-title">{n.title}</div>
            <div className="sidebar-list-item-subtitle">
              {n.content.substring(0, 50) || 'Empty note'} · {new Date(n.updatedAt).toLocaleDateString()}
            </div>
          </div>
          <button className="sidebar-list-item-action" onClick={e => { e.stopPropagation(); deleteNote(n.id); }}>
            {Icons.close}
          </button>
        </button>
      ))}
    </div>
  );
};

// ============================================================
// Calculator Sidebar App
// ============================================================
const CalculatorSidebarApp: React.FC = () => {
  const [expression, setExpression] = useState('');
  const [display, setDisplay] = useState('0');
  const [lastResult, setLastResult] = useState<string | null>(null);
  const [mode, setMode] = useState<'standard' | 'scientific'>('standard');

  const handleInput = (val: string) => {
    if (lastResult !== null && /[0-9.]/.test(val)) {
      setExpression('');
      setDisplay(val);
      setLastResult(null);
      return;
    }
    if (lastResult !== null) {
      setExpression(lastResult + val);
      setDisplay(lastResult + val);
      setLastResult(null);
      return;
    }
    if (val === '.' && display.includes('.') && !expression.includes(display + '.')) return;
    const newDisplay = display === '0' && val !== '.' ? val : display + val;
    setDisplay(newDisplay);
    setExpression(expression + val);
  };

  const handleOperator = (op: string) => {
    setLastResult(null);
    setExpression(expression + op);
    setDisplay(expression + op);
  };

  const handleClear = () => { setExpression(''); setDisplay('0'); setLastResult(null); };

  const handleBackspace = () => {
    if (lastResult !== null) { handleClear(); return; }
    const ne = expression.slice(0, -1);
    setExpression(ne);
    setDisplay(ne || '0');
  };

  const handleEquals = () => {
    try {
      const sanitized = expression
        .replace(/×/g, '*').replace(/÷/g, '/')
        .replace(/sin\(/g, 'Math.sin(').replace(/cos\(/g, 'Math.cos(').replace(/tan\(/g, 'Math.tan(')
        .replace(/sqrt\(/g, 'Math.sqrt(').replace(/log\(/g, 'Math.log10(').replace(/ln\(/g, 'Math.log(')
        .replace(/π/g, 'Math.PI').replace(/e(?![a-z])/g, 'Math.E')
        .replace(/\^/g, '**');
      const result = Function('"use strict"; return (' + sanitized + ')')();
      const resultStr = Number.isFinite(result) ? String(Math.round(result * 1e12) / 1e12) : 'Error';
      setDisplay(resultStr);
      setLastResult(resultStr);
    } catch {
      setDisplay('Error');
      setLastResult(null);
    }
  };

  const handleScientific = (fn: string) => {
    setExpression(expression + fn + '(');
    setDisplay(expression + fn + '(');
    setLastResult(null);
  };

  const stdButtons = [
    { label: 'C', action: handleClear, type: 'operator' },
    { label: '⌫', action: handleBackspace, type: 'operator' },
    { label: '%', action: () => handleOperator('%'), type: 'operator' },
    { label: '÷', action: () => handleOperator('÷'), type: 'operator' },
    { label: '7', action: () => handleInput('7'), type: 'number' },
    { label: '8', action: () => handleInput('8'), type: 'number' },
    { label: '9', action: () => handleInput('9'), type: 'number' },
    { label: '×', action: () => handleOperator('×'), type: 'operator' },
    { label: '4', action: () => handleInput('4'), type: 'number' },
    { label: '5', action: () => handleInput('5'), type: 'number' },
    { label: '6', action: () => handleInput('6'), type: 'number' },
    { label: '−', action: () => handleOperator('-'), type: 'operator' },
    { label: '1', action: () => handleInput('1'), type: 'number' },
    { label: '2', action: () => handleInput('2'), type: 'number' },
    { label: '3', action: () => handleInput('3'), type: 'number' },
    { label: '+', action: () => handleOperator('+'), type: 'operator' },
    { label: '0', action: () => handleInput('0'), type: 'number', wide: true },
    { label: '.', action: () => handleInput('.'), type: 'number' },
    { label: '=', action: handleEquals, type: 'action' },
  ];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', flex: 1 }}>
      <div className="calc-mode-toggle">
        <button className={`calc-mode-btn ${mode === 'standard' ? 'calc-mode-btn--active' : ''}`} onClick={() => setMode('standard')}>Standard</button>
        <button className={`calc-mode-btn ${mode === 'scientific' ? 'calc-mode-btn--active' : ''}`} onClick={() => setMode('scientific')}>Scientific</button>
      </div>
      <div className="calc-display">
        <div className="calc-expression">{expression || '\u00A0'}</div>
        <div className="calc-result">{display}</div>
      </div>
      {mode === 'scientific' && (
        <div className="calc-grid" style={{ gridTemplateColumns: 'repeat(5, 1fr)' }}>
          {['sin', 'cos', 'tan', 'sqrt', 'log', 'ln', 'π', 'e', '^', '(', ')'].map(fn => (
            <button key={fn} className="calc-btn calc-btn--operator" onClick={() => {
              if (['sin','cos','tan','sqrt','log','ln'].includes(fn)) handleScientific(fn);
              else if (fn === 'π' || fn === 'e') handleInput(fn);
              else handleInput(fn);
            }}>{fn}</button>
          ))}
        </div>
      )}
      <div className="calc-grid">
        {stdButtons.map((btn, i) => (
          <button
            key={i}
            className={`calc-btn calc-btn--${btn.type} ${btn.wide ? 'calc-btn--wide' : ''}`}
            onClick={btn.action}
          >{btn.label}</button>
        ))}
      </div>
    </div>
  );
};

// ============================================================
// Translator Sidebar App
// ============================================================
const LANGUAGES = [
  { code: 'auto', name: 'Auto-detect' },
  { code: 'en', name: 'English' },
  { code: 'es', name: 'Spanish' },
  { code: 'fr', name: 'French' },
  { code: 'de', name: 'German' },
  { code: 'it', name: 'Italian' },
  { code: 'pt', name: 'Portuguese' },
  { code: 'ru', name: 'Russian' },
  { code: 'zh', name: 'Chinese' },
  { code: 'ja', name: 'Japanese' },
  { code: 'ko', name: 'Korean' },
  { code: 'ar', name: 'Arabic' },
  { code: 'hi', name: 'Hindi' },
  { code: 'tr', name: 'Turkish' },
  { code: 'uk', name: 'Ukrainian' },
  { code: 'pl', name: 'Polish' },
  { code: 'nl', name: 'Dutch' },
];

const TranslatorSidebarApp: React.FC = () => {
  const [sourceLang, setSourceLang] = useState('auto');
  const [targetLang, setTargetLang] = useState('en');
  const [sourceText, setSourceText] = useState('');
  const [translatedText, setTranslatedText] = useState('');
  const [isTranslating, setIsTranslating] = useState(false);

  const swap = () => {
    if (sourceLang === 'auto') return;
    const sl = sourceLang;
    setSourceLang(targetLang);
    setTargetLang(sl);
    setSourceText(translatedText);
    setTranslatedText(sourceText);
  };

  const translate = async () => {
    if (!sourceText.trim()) return;
    setIsTranslating(true);
    try {
      const sl = sourceLang === 'auto' ? 'auto' : sourceLang;
      const url = `https://translate.googleapis.com/translate_a/single?client=gtx&sl=${sl}&tl=${targetLang}&dt=t&q=${encodeURIComponent(sourceText)}`;
      const resp = await fetch(url);
      const data = await resp.json();
      const translated = data[0]?.map((s: any) => s[0]).join('') || '';
      setTranslatedText(translated);
    } catch {
      setTranslatedText('[Translation failed — check your internet connection]');
    }
    setIsTranslating(false);
  };

  return (
    <div className="translator-container">
      <div className="translator-lang-row">
        <select className="translator-lang-select" value={sourceLang} onChange={e => setSourceLang(e.target.value)}>
          {LANGUAGES.map(l => <option key={l.code} value={l.code}>{l.name}</option>)}
        </select>
        <button className="translator-swap-btn" onClick={swap} title="Swap languages">
          <svg viewBox="0 0 16 16" width="14" height="14"><path d="M4 6l-3 3 3 3M12 4l3 3-3 3M1 9h14M15 7H1" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" fill="none"/></svg>
        </button>
        <select className="translator-lang-select" value={targetLang} onChange={e => setTargetLang(e.target.value)}>
          {LANGUAGES.filter(l => l.code !== 'auto').map(l => <option key={l.code} value={l.code}>{l.name}</option>)}
        </select>
      </div>
      <textarea className="translator-input" value={sourceText} onChange={e => setSourceText(e.target.value)} placeholder="Enter text to translate..." />
      <div className="translator-divider">
        <button className="translator-translate-btn" onClick={translate} disabled={isTranslating}>
          {isTranslating ? 'Translating...' : 'Translate'}
        </button>
      </div>
      <textarea className="translator-output" value={translatedText} readOnly placeholder="Translation will appear here..." />
    </div>
  );
};

// ============================================================
// Read Later Sidebar App
// ============================================================
const ReadLaterSidebarApp: React.FC = () => {
  const { readLaterItems, addReadLater, removeReadLater } = useSidebarStore();

  const addCurrentPage = () => {
    const tab = useBrowserStore.getState().getActiveTab();
    if (tab && !isInternalPage(tab.url)) {
      addReadLater({ url: tab.url, title: tab.title, favicon: tab.favicon });
    }
  };

  const navigate = (url: string) => {
    const store = useBrowserStore.getState();
    if (store.activeTabId) {
      store.updateTab(store.activeTabId, { url, isLoading: true });
      setTimeout(() => document.dispatchEvent(new CustomEvent('nova:navigate', { detail: { url } })), 50);
    }
  };

  return (
    <div className="sidebar-body">
      <button className="notes-add-btn" onClick={addCurrentPage}>
        {Icons.plus} <span>Save current page</span>
      </button>
      {readLaterItems.length === 0 ? (
        <div className="sidebar-empty">{Icons.readlater}<span className="sidebar-empty-text">No saved pages</span></div>
      ) : readLaterItems.map(item => (
        <div key={item.id} className="sidebar-list-item" onClick={() => navigate(item.url)} style={{ cursor: 'pointer' }}>
          <img className="sidebar-list-item-favicon" src={item.favicon || `https://www.google.com/s2/favicons?domain=${new URL(item.url).hostname}&sz=16`} alt="" onError={e => (e.currentTarget.style.display = 'none')} />
          <div className="sidebar-list-item-text">
            <div className="sidebar-list-item-title">{item.title}</div>
            <div className="sidebar-list-item-subtitle">{new Date(item.addedAt).toLocaleDateString()}</div>
          </div>
          <button className="sidebar-list-item-action" onClick={e => { e.stopPropagation(); removeReadLater(item.id); }}>
            {Icons.close}
          </button>
        </div>
      ))}
    </div>
  );
};

// ============================================================
// Web Panel App
// ============================================================
const WebPanelApp: React.FC<{ panelId: string }> = ({ panelId }) => {
  const { webPanels } = useSidebarStore();
  const panel = webPanels.find(p => p.id === panelId);
  if (!panel) return null;

  return (
    <webview
      className="web-panel-webview"
      src={panel.url}
      style={{ flex: 1, width: '100%' }}
      partition="persist:default"
    />
  );
};

// ============================================================
// Add Web Panel Dialog
// ============================================================
const AddWebPanelDialog: React.FC<{ onClose: () => void }> = ({ onClose }) => {
  const [url, setUrl] = useState('https://');
  const [title, setTitle] = useState('');
  const { addWebPanel } = useSidebarStore();

  const handleAdd = () => {
    if (!url || url === 'https://') return;
    addWebPanel({ title: title || new URL(url).hostname, url, favicon: `https://www.google.com/s2/favicons?domain=${new URL(url).hostname}&sz=16` });
    onClose();
  };

  return (
    <div className="web-panel-add">
      <input placeholder="Panel title" value={title} onChange={e => setTitle(e.target.value)} />
      <input placeholder="URL (e.g. https://web.telegram.org)" value={url} onChange={e => setUrl(e.target.value)} onKeyDown={e => e.key === 'Enter' && handleAdd()} />
      <div style={{ display: 'flex', gap: 8 }}>
        <button onClick={handleAdd}>Add panel</button>
        <button onClick={onClose} style={{ background: 'var(--bg-secondary)', color: 'var(--text-primary)' }}>Cancel</button>
      </div>
    </div>
  );
};

// ============================================================
// Sidebar Settings
// ============================================================
const SidebarSettings: React.FC = () => {
  const { enabledApps, setEnabledApps, webPanels, removeWebPanel } = useSidebarStore();

  const toggleBuiltinApp = (appId: SidebarAppId) => {
    if (enabledApps.includes(appId)) {
      setEnabledApps(enabledApps.filter(a => a !== appId));
    } else {
      setEnabledApps([...enabledApps, appId]);
    }
  };

  return (
    <div className="sidebar-body">
      <div className="sidebar-date-group">Built-in apps</div>
      <div className="sidebar-settings-list">
        {Object.entries(APP_META).map(([id, meta]) => (
          <div key={id} className="sidebar-settings-item">
            {meta.icon}
            <label>{meta.label}</label>
            <input type="checkbox" className="sidebar-settings-checkbox" checked={enabledApps.includes(id)} onChange={() => toggleBuiltinApp(id)} />
          </div>
        ))}
      </div>
      {webPanels.length > 0 && (
        <>
          <div className="sidebar-date-group">Web panels</div>
          <div className="sidebar-settings-list">
            {webPanels.map(p => (
              <div key={p.id} className="sidebar-settings-item">
                <img src={p.favicon} alt="" width={16} height={16} style={{ borderRadius: 2 }} />
                <label>{p.title}</label>
                <button className="sidebar-list-item-action" onClick={() => removeWebPanel(p.id)} style={{ opacity: 1 }}>
                  {Icons.trash}
                </button>
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  );
};

// ============================================================
// MAIN SIDEBAR PANEL COMPONENT
// ============================================================
export const SidebarPanel: React.FC = () => {
  const sidebar = useSidebarStore();
  const [isResizing, setIsResizing] = useState(false);
  const [showAddPanel, setShowAddPanel] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const resizeRef = useRef<{ startX: number; startWidth: number } | null>(null);

  // Resize handling
  const handleMouseDown = useCallback((e: React.MouseEvent) => {
    e.preventDefault();
    resizeRef.current = { startX: e.clientX, startWidth: sidebar.width };
    setIsResizing(true);
  }, [sidebar.width]);

  useEffect(() => {
    if (!isResizing) return;
    const handleMouseMove = (e: MouseEvent) => {
      if (!resizeRef.current) return;
      const delta = resizeRef.current.startX - e.clientX;
      sidebar.setWidth(resizeRef.current.startWidth + delta);
    };
    const handleMouseUp = () => setIsResizing(false);
    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('mouseup', handleMouseUp);
    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleMouseUp);
    };
  }, [isResizing]);

  // Keyboard shortcut Ctrl+B
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.ctrlKey && e.key === 'b') {
        e.preventDefault();
        sidebar.toggle();
      }
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, []);

  if (!sidebar.isOpen) return null;

  const isWebPanel = sidebar.activeApp && !APP_META[sidebar.activeApp] && sidebar.activeApp !== 'ai' && sidebar.activeApp !== 'settings';
  const webPanel = isWebPanel ? sidebar.webPanels.find(p => p.id === sidebar.activeApp) : null;

  const getAppTitle = () => {
    if (showSettings) return 'Sidebar Settings';
    if (showAddPanel) return 'Add Web Panel';
    if (webPanel) return webPanel.title;
    if (sidebar.activeApp && APP_META[sidebar.activeApp]) return APP_META[sidebar.activeApp].label;
    return 'Sidebar';
  };

  const renderActiveApp = () => {
    if (showSettings) return <SidebarSettings />;
    if (showAddPanel) return <AddWebPanelDialog onClose={() => setShowAddPanel(false)} />;
    if (isWebPanel && sidebar.activeApp) return <WebPanelApp panelId={sidebar.activeApp} />;
    switch (sidebar.activeApp) {
      case 'bookmarks': return <BookmarksSidebarApp />;
      case 'history': return <HistorySidebarApp />;
      case 'downloads': return <DownloadsSidebarApp />;
      case 'notes': return <NotesSidebarApp />;
      case 'calculator': return <CalculatorSidebarApp />;
      case 'translator': return <TranslatorSidebarApp />;
      case 'readlater': return <ReadLaterSidebarApp />;
      case 'ai': return <AiAssistant />;
      default: return <div className="sidebar-empty"><span className="sidebar-empty-text">Select an app</span></div>;
    }
  };

  return (
    <div
      className={`sidebar-panel ${!sidebar.isExpanded ? 'sidebar-panel--collapsed' : ''}`}
      style={{ width: sidebar.isExpanded ? sidebar.width : 48 }}
    >
      {/* Resize handle */}
      {sidebar.isExpanded && (
        <div
          className={`sidebar-resize-handle ${isResizing ? 'sidebar-resize-handle--active' : ''}`}
          onMouseDown={handleMouseDown}
        />
      )}

      {/* Icon strip */}
      <div className="sidebar-strip">
        {/* Toggle expand/collapse */}
        <button
          className="sidebar-strip-btn"
          onClick={() => sidebar.setExpanded(!sidebar.isExpanded)}
          title={sidebar.isExpanded ? 'Collapse sidebar' : 'Expand sidebar'}
        >
          {sidebar.isExpanded ? Icons.collapse : Icons.expand}
        </button>

        <div className="sidebar-strip-separator" />

        {/* Built-in apps */}
        {sidebar.enabledApps.filter(id => APP_META[id]).map(appId => (
          <button
            key={appId}
            className={`sidebar-strip-btn ${sidebar.activeApp === appId && sidebar.isExpanded ? 'sidebar-strip-btn--active' : ''}`}
            onClick={() => { setShowSettings(false); setShowAddPanel(false); sidebar.setActiveApp(appId); }}
            title={APP_META[appId].label}
          >
            {APP_META[appId].icon}
          </button>
        ))}

        {/* Web panels */}
        {sidebar.webPanels.length > 0 && <div className="sidebar-strip-separator" />}
        {sidebar.webPanels.map(panel => (
          <button
            key={panel.id}
            className={`sidebar-strip-btn ${sidebar.activeApp === panel.id && sidebar.isExpanded ? 'sidebar-strip-btn--active' : ''}`}
            onClick={() => { setShowSettings(false); setShowAddPanel(false); sidebar.setActiveApp(panel.id); }}
            title={panel.title}
            onContextMenu={e => { e.preventDefault(); sidebar.removeWebPanel(panel.id); }}
          >
            <img src={panel.favicon} alt="" width={20} height={20} style={{ borderRadius: 3 }} onError={e => (e.currentTarget.style.display = 'none')} />
          </button>
        ))}

        {/* Bottom buttons */}
        <div className="sidebar-strip-bottom">
          <button className="sidebar-strip-btn" onClick={() => { setShowSettings(false); setShowAddPanel(true); sidebar.setExpanded(true); }} title="Add web panel">
            {Icons.plus}
          </button>
          <button
            className={`sidebar-strip-btn ${showSettings ? 'sidebar-strip-btn--active' : ''}`}
            onClick={() => { setShowAddPanel(false); setShowSettings(!showSettings); sidebar.setExpanded(true); }}
            title="Sidebar settings"
          >
            {Icons.settings}
          </button>
        </div>
      </div>

      {/* Content panel (only when expanded) */}
      {sidebar.isExpanded && (
        <div className="sidebar-content">
          <div className="sidebar-header">
            <span className="sidebar-header-title">{getAppTitle()}</span>
            <button className="sidebar-header-close" onClick={() => sidebar.close()} title="Close sidebar">
              {Icons.close}
            </button>
          </div>
          {renderActiveApp()}
        </div>
      )}
    </div>
  );
};
