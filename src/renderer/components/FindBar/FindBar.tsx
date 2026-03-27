import React, { useRef, useEffect } from 'react';
import { useBrowserStore } from '../../store/browserStore';
import './FindBar.css';

export const FindBar: React.FC = () => {
  const {
    showFindBar, findText, findResult, findMatchCase,
    setShowFindBar, setFindText, setFindMatchCase,
  } = useBrowserStore();
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (showFindBar && inputRef.current) {
      inputRef.current.focus();
      inputRef.current.select();
    }
  }, [showFindBar]);

  if (!showFindBar) return null;

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Escape') {
      setShowFindBar(false);
    } else if (e.key === 'Enter') {
      // Find next
      document.dispatchEvent(new CustomEvent('nova:find-next', { detail: { forward: !e.shiftKey } }));
    }
  };

  const handleFindNext = () => {
    document.dispatchEvent(new CustomEvent('nova:find-next', { detail: { forward: true } }));
  };

  const handleFindPrev = () => {
    document.dispatchEvent(new CustomEvent('nova:find-next', { detail: { forward: false } }));
  };

  return (
    <div className="find-bar animate-slide-down" role="search" aria-label="Find on page">
      <div className="find-bar-input-group">
        <input
          ref={inputRef}
          className="find-bar-input"
          type="text"
          value={findText}
          onChange={(e) => setFindText(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder="Find on page"
          aria-label="Search text"
        />
        {findText && findResult && (
          <span className="find-bar-count">
            {findResult.matches > 0
              ? `${findResult.activeMatchOrdinal} of ${findResult.matches}`
              : 'No matches'}
          </span>
        )}
      </div>
      <button className="icon-btn" onClick={handleFindPrev} title="Previous match" aria-label="Previous match" disabled={!findResult || findResult.matches === 0}>
        <svg width="14" height="14" viewBox="0 0 16 16"><path d="M4 10l4-4 4 4" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/></svg>
      </button>
      <button className="icon-btn" onClick={handleFindNext} title="Next match" aria-label="Next match" disabled={!findResult || findResult.matches === 0}>
        <svg width="14" height="14" viewBox="0 0 16 16"><path d="M4 6l4 4 4-4" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/></svg>
      </button>
      <div className="find-bar-separator" />
      <label className="find-bar-option">
        <input
          type="checkbox"
          checked={findMatchCase}
          onChange={(e) => setFindMatchCase(e.target.checked)}
        />
        <span>Match case</span>
      </label>
      <button className="icon-btn" onClick={() => setShowFindBar(false)} title="Close (Esc)" aria-label="Close find bar">
        <svg width="14" height="14" viewBox="0 0 14 14"><path d="M2 2l10 10M12 2L2 12" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/></svg>
      </button>
    </div>
  );
};
