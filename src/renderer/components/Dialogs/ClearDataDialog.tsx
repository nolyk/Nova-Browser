import React, { useState } from 'react';
import './Dialogs.css';

interface ClearDataDialogProps {
  isOpen: boolean;
  onClose: () => void;
}

export const ClearDataDialog: React.FC<ClearDataDialogProps> = ({ isOpen, onClose }) => {
  const [timeRange, setTimeRange] = useState('all');
  const [types, setTypes] = useState({
    history: true,
    cookies: true,
    cache: true,
    passwords: false,
    autofill: false,
    localStorage: false,
  });

  if (!isOpen) return null;

  const handleToggleType = (key: keyof typeof types) => {
    setTypes(prev => ({ ...prev, [key]: !prev[key] }));
  };

  const handleClear = async () => {
    const selectedTypes = Object.entries(types)
      .filter(([_, checked]) => checked)
      .map(([key]) => key);

    if (selectedTypes.length === 0) return;

    if (window.electronAPI) {
      await window.electronAPI.privacyClearData(selectedTypes, timeRange);
    }
    onClose();
  };

  return (
    <div className="dialog-overlay" onClick={onClose}>
      <div className="dialog" onClick={e => e.stopPropagation()} style={{ minWidth: 460 }}>
        <div className="dialog-header">
          <h2>Clear Browsing Data</h2>
          <button className="icon-btn" onClick={onClose} aria-label="Close">
            <svg width="14" height="14" viewBox="0 0 14 14"><path d="M2 2l10 10M12 2L2 12" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/></svg>
          </button>
        </div>
        <div className="dialog-body">
          <div className="form-group">
            <label className="form-label">Time range</label>
            <select className="select" value={timeRange} onChange={e => setTimeRange(e.target.value)} style={{ width: '100%' }}>
              <option value="hour">Last hour</option>
              <option value="day">Last 24 hours</option>
              <option value="week">Last 7 days</option>
              <option value="month">Last 4 weeks</option>
              <option value="all">All time</option>
            </select>
          </div>
          <div className="clear-data-types">
            <label className="checkbox-label">
              <input type="checkbox" checked={types.history} onChange={() => handleToggleType('history')} />
              <div>
                <div>Browsing history</div>
                <div className="clear-data-desc">Clears your browsing history</div>
              </div>
            </label>
            <label className="checkbox-label">
              <input type="checkbox" checked={types.cookies} onChange={() => handleToggleType('cookies')} />
              <div>
                <div>Cookies and site data</div>
                <div className="clear-data-desc">Signs you out of most sites</div>
              </div>
            </label>
            <label className="checkbox-label">
              <input type="checkbox" checked={types.cache} onChange={() => handleToggleType('cache')} />
              <div>
                <div>Cached images and files</div>
                <div className="clear-data-desc">Frees up space, pages may load slower initially</div>
              </div>
            </label>
            <label className="checkbox-label">
              <input type="checkbox" checked={types.passwords} onChange={() => handleToggleType('passwords')} />
              <div>
                <div>Passwords</div>
                <div className="clear-data-desc">Removes all saved passwords</div>
              </div>
            </label>
            <label className="checkbox-label">
              <input type="checkbox" checked={types.autofill} onChange={() => handleToggleType('autofill')} />
              <div>
                <div>Autofill form data</div>
                <div className="clear-data-desc">Addresses, phone numbers, and more</div>
              </div>
            </label>
            <label className="checkbox-label">
              <input type="checkbox" checked={types.localStorage} onChange={() => handleToggleType('localStorage')} />
              <div>
                <div>Site settings and local storage</div>
                <div className="clear-data-desc">Resets permissions and preferences for sites</div>
              </div>
            </label>
          </div>
        </div>
        <div className="dialog-footer">
          <button className="btn btn-secondary" onClick={onClose}>Cancel</button>
          <button className="btn btn-danger" onClick={handleClear}>Clear data</button>
        </div>
      </div>
    </div>
  );
};
