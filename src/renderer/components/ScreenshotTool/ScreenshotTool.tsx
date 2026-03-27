import React, { useState, useRef, useEffect, useCallback } from 'react';
import './ScreenshotTool.css';

type ScreenshotMode = 'visible' | 'fullpage' | 'area' | 'element';
type EditorTool = 'arrow' | 'rect' | 'ellipse' | 'draw' | 'text' | 'blur' | 'highlight' | 'crop';

interface DrawAction {
  tool: EditorTool;
  color: string;
  lineWidth: number;
  points: { x: number; y: number }[];
  text?: string;
  fontSize?: number;
}

interface ScreenshotToolProps {
  onClose: () => void;
}

export const ScreenshotTool: React.FC<ScreenshotToolProps> = ({ onClose }) => {
  const [mode, setMode] = useState<ScreenshotMode | null>(null);
  const [imageData, setImageData] = useState<string | null>(null);
  const [isCapturing, setIsCapturing] = useState(false);

  // Area selection state
  const [selStart, setSelStart] = useState<{ x: number; y: number } | null>(null);
  const [selEnd, setSelEnd] = useState<{ x: number; y: number } | null>(null);
  const [isSelecting, setIsSelecting] = useState(false);

  const captureVisible = useCallback(async () => {
    setIsCapturing(true);
    try {
      // Use the active webview to capture
      const webview = document.querySelector('webview.webview-active') as any;
      if (webview && webview.capturePage) {
        const img = await webview.capturePage();
        setImageData(img.toDataURL());
      } else {
        // Fallback: capture via electronAPI
        if (window.electronAPI) {
          const dataUrl = await window.electronAPI.invoke('screenshot:capture-visible');
          if (dataUrl) setImageData(dataUrl);
        }
      }
    } catch (err) {
      console.error('Screenshot capture failed:', err);
    }
    setIsCapturing(false);
  }, []);

  const captureFullPage = useCallback(async () => {
    setIsCapturing(true);
    try {
      const webview = document.querySelector('webview.webview-active') as any;
      if (webview) {
        // Get page dimensions
        const dims = await webview.executeJavaScript(
          `JSON.stringify({ width: document.documentElement.scrollWidth, height: document.documentElement.scrollHeight, viewH: window.innerHeight })`
        );
        const { width, height, viewH } = JSON.parse(dims);

        // Create off-screen canvas
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d')!;

        // Scroll and capture each viewport
        const steps = Math.ceil(height / viewH);
        for (let i = 0; i < steps; i++) {
          const scrollY = i * viewH;
          await webview.executeJavaScript(`window.scrollTo(0, ${scrollY})`);
          await new Promise(r => setTimeout(r, 150));
          const img = await webview.capturePage();
          const dataUrl = img.toDataURL();
          const image = new Image();
          await new Promise<void>((resolve) => {
            image.onload = () => {
              const drawH = Math.min(viewH, height - scrollY);
              ctx.drawImage(image, 0, 0, image.width, drawH, 0, scrollY, width, drawH);
              resolve();
            };
            image.src = dataUrl;
          });
        }
        // Reset scroll
        await webview.executeJavaScript('window.scrollTo(0, 0)');
        setImageData(canvas.toDataURL('image/png'));
      }
    } catch (err) {
      console.error('Full page capture failed:', err);
      // Fallback to visible
      await captureVisible();
    }
    setIsCapturing(false);
  }, [captureVisible]);

  const handleModeSelect = async (m: ScreenshotMode) => {
    setMode(m);
    if (m === 'visible') {
      await captureVisible();
    } else if (m === 'fullpage') {
      await captureFullPage();
    }
    // 'area' and 'element' handled by overlay interaction
  };

  // Area selection handlers
  const handleOverlayMouseDown = (e: React.MouseEvent) => {
    if (mode !== 'area') return;
    setSelStart({ x: e.clientX, y: e.clientY });
    setSelEnd({ x: e.clientX, y: e.clientY });
    setIsSelecting(true);
  };

  const handleOverlayMouseMove = (e: React.MouseEvent) => {
    if (!isSelecting || mode !== 'area') return;
    setSelEnd({ x: e.clientX, y: e.clientY });
  };

  const handleOverlayMouseUp = async () => {
    if (!isSelecting || !selStart || !selEnd || mode !== 'area') return;
    setIsSelecting(false);

    const x = Math.min(selStart.x, selEnd.x);
    const y = Math.min(selStart.y, selEnd.y);
    const w = Math.abs(selEnd.x - selStart.x);
    const h = Math.abs(selEnd.y - selStart.y);

    if (w < 10 || h < 10) { setSelStart(null); setSelEnd(null); return; }

    // Capture visible first, then crop
    try {
      const webview = document.querySelector('webview.webview-active') as any;
      if (webview && webview.capturePage) {
        const img = await webview.capturePage();
        const fullDataUrl = img.toDataURL();
        
        // Get webview bounds to calculate offset
        const rect = (webview as HTMLElement).getBoundingClientRect();
        const cropX = x - rect.left;
        const cropY = y - rect.top;

        const image = new Image();
        image.onload = () => {
          const canvas = document.createElement('canvas');
          const scaleX = image.width / rect.width;
          const scaleY = image.height / rect.height;
          canvas.width = w * scaleX;
          canvas.height = h * scaleY;
          const ctx = canvas.getContext('2d')!;
          ctx.drawImage(image, cropX * scaleX, cropY * scaleY, w * scaleX, h * scaleY, 0, 0, canvas.width, canvas.height);
          setImageData(canvas.toDataURL('image/png'));
        };
        image.src = fullDataUrl;
      }
    } catch {
      await captureVisible();
    }
    setSelStart(null);
    setSelEnd(null);
  };

  // Show mode picker if no mode selected
  if (!mode) {
    return (
      <>
        <div className="screenshot-overlay" onClick={onClose} />
        <div className="screenshot-mode-picker">
          <button className="screenshot-mode-btn" onClick={() => handleModeSelect('visible')}>
            <svg viewBox="0 0 32 32"><rect x="4" y="6" width="24" height="20" rx="2" fill="none" stroke="currentColor" strokeWidth="2"/><path d="M4 10h24" stroke="currentColor" strokeWidth="1.5"/></svg>
            <span className="screenshot-mode-label">Visible area</span>
          </button>
          <button className="screenshot-mode-btn" onClick={() => handleModeSelect('fullpage')}>
            <svg viewBox="0 0 32 32"><rect x="8" y="2" width="16" height="28" rx="2" fill="none" stroke="currentColor" strokeWidth="2"/><path d="M12 8h8M12 13h8M12 18h5" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round"/></svg>
            <span className="screenshot-mode-label">Full page</span>
          </button>
          <button className="screenshot-mode-btn" onClick={() => handleModeSelect('area')}>
            <svg viewBox="0 0 32 32"><rect x="6" y="8" width="20" height="16" rx="1" fill="none" stroke="currentColor" strokeWidth="2" strokeDasharray="4 2"/><circle cx="6" cy="8" r="2" fill="currentColor"/><circle cx="26" cy="8" r="2" fill="currentColor"/><circle cx="6" cy="24" r="2" fill="currentColor"/><circle cx="26" cy="24" r="2" fill="currentColor"/></svg>
            <span className="screenshot-mode-label">Select area</span>
          </button>
        </div>
      </>
    );
  }

  // Area selection overlay
  if (mode === 'area' && !imageData) {
    const selRect = selStart && selEnd ? {
      x: Math.min(selStart.x, selEnd.x),
      y: Math.min(selStart.y, selEnd.y),
      w: Math.abs(selEnd.x - selStart.x),
      h: Math.abs(selEnd.y - selStart.y),
    } : null;

    return (
      <div
        className="screenshot-overlay"
        onMouseDown={handleOverlayMouseDown}
        onMouseMove={handleOverlayMouseMove}
        onMouseUp={handleOverlayMouseUp}
        style={{ cursor: 'crosshair' }}
      >
        {selRect && selRect.w > 0 && (
          <div className="screenshot-selection" style={{ left: selRect.x, top: selRect.y, width: selRect.w, height: selRect.h }}>
            <div className="screenshot-selection-size">{selRect.w} × {selRect.h}</div>
          </div>
        )}
      </div>
    );
  }

  // Loading state
  if (isCapturing || !imageData) {
    return (
      <div className="screenshot-overlay" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'wait' }}>
        <div style={{ color: 'white', fontSize: 18 }}>Capturing...</div>
      </div>
    );
  }

  // Editor
  return <ScreenshotEditor imageData={imageData} onClose={onClose} />;
};

// ============================================================
// Screenshot Editor
// ============================================================
const ScreenshotEditor: React.FC<{ imageData: string; onClose: () => void }> = ({ imageData, onClose }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [tool, setTool] = useState<EditorTool>('arrow');
  const [color, setColor] = useState('#ff0000');
  const [lineWidth, setLineWidth] = useState(3);
  const [actions, setActions] = useState<DrawAction[]>([]);
  const [undoneActions, setUndoneActions] = useState<DrawAction[]>([]);
  const [isDrawing, setIsDrawing] = useState(false);
  const [currentPoints, setCurrentPoints] = useState<{ x: number; y: number }[]>([]);
  const imgRef = useRef<HTMLImageElement | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  // Load image
  useEffect(() => {
    const img = new Image();
    img.onload = () => {
      imgRef.current = img;
      redraw();
    };
    img.src = imageData;
  }, [imageData]);

  const redraw = useCallback(() => {
    const canvas = canvasRef.current;
    const img = imgRef.current;
    if (!canvas || !img) return;

    canvas.width = img.width;
    canvas.height = img.height;
    const ctx = canvas.getContext('2d')!;
    ctx.drawImage(img, 0, 0);

    // Draw all actions
    for (const action of actions) {
      drawAction(ctx, action);
    }
  }, [actions]);

  useEffect(() => { redraw(); }, [redraw]);

  const drawAction = (ctx: CanvasRenderingContext2D, action: DrawAction) => {
    ctx.strokeStyle = action.color;
    ctx.fillStyle = action.color;
    ctx.lineWidth = action.lineWidth;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    const pts = action.points;
    if (pts.length < 2 && action.tool !== 'text') return;

    switch (action.tool) {
      case 'draw':
        ctx.beginPath();
        ctx.moveTo(pts[0].x, pts[0].y);
        for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i].x, pts[i].y);
        ctx.stroke();
        break;

      case 'arrow': {
        const start = pts[0];
        const end = pts[pts.length - 1];
        ctx.beginPath();
        ctx.moveTo(start.x, start.y);
        ctx.lineTo(end.x, end.y);
        ctx.stroke();
        // Arrowhead
        const angle = Math.atan2(end.y - start.y, end.x - start.x);
        const headLen = 15;
        ctx.beginPath();
        ctx.moveTo(end.x, end.y);
        ctx.lineTo(end.x - headLen * Math.cos(angle - Math.PI / 6), end.y - headLen * Math.sin(angle - Math.PI / 6));
        ctx.lineTo(end.x - headLen * Math.cos(angle + Math.PI / 6), end.y - headLen * Math.sin(angle + Math.PI / 6));
        ctx.closePath();
        ctx.fill();
        break;
      }

      case 'rect': {
        const x = Math.min(pts[0].x, pts[pts.length - 1].x);
        const y = Math.min(pts[0].y, pts[pts.length - 1].y);
        const w = Math.abs(pts[pts.length - 1].x - pts[0].x);
        const h = Math.abs(pts[pts.length - 1].y - pts[0].y);
        ctx.strokeRect(x, y, w, h);
        break;
      }

      case 'ellipse': {
        const cx = (pts[0].x + pts[pts.length - 1].x) / 2;
        const cy = (pts[0].y + pts[pts.length - 1].y) / 2;
        const rx = Math.abs(pts[pts.length - 1].x - pts[0].x) / 2;
        const ry = Math.abs(pts[pts.length - 1].y - pts[0].y) / 2;
        ctx.beginPath();
        ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
        ctx.stroke();
        break;
      }

      case 'highlight': {
        ctx.save();
        ctx.globalAlpha = 0.3;
        ctx.strokeStyle = '#ffff00';
        ctx.lineWidth = 20;
        ctx.beginPath();
        ctx.moveTo(pts[0].x, pts[0].y);
        for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i].x, pts[i].y);
        ctx.stroke();
        ctx.restore();
        break;
      }

      case 'blur': {
        const canvas2 = document.createElement('canvas');
        const x1 = Math.min(...pts.map(p => p.x)) - 10;
        const y1 = Math.min(...pts.map(p => p.y)) - 10;
        const x2 = Math.max(...pts.map(p => p.x)) + 10;
        const y2 = Math.max(...pts.map(p => p.y)) + 10;
        const w = x2 - x1;
        const h = y2 - y1;
        if (w <= 0 || h <= 0) break;
        canvas2.width = w;
        canvas2.height = h;
        const ctx2 = canvas2.getContext('2d')!;
        ctx2.drawImage(ctx.canvas, x1, y1, w, h, 0, 0, w, h);
        // Pixelate
        const pixelSize = 8;
        ctx2.imageSmoothingEnabled = false;
        ctx2.drawImage(canvas2, 0, 0, w, h, 0, 0, w / pixelSize, h / pixelSize);
        ctx2.drawImage(canvas2, 0, 0, w / pixelSize, h / pixelSize, 0, 0, w, h);
        ctx.drawImage(canvas2, x1, y1);
        break;
      }

      case 'text': {
        if (!action.text || pts.length === 0) break;
        ctx.font = `${action.fontSize || 20}px sans-serif`;
        ctx.fillText(action.text, pts[0].x, pts[0].y);
        break;
      }
    }
  };

  const getCanvasCoords = (e: React.MouseEvent) => {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 0, y: 0 };
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    return { x: (e.clientX - rect.left) * scaleX, y: (e.clientY - rect.top) * scaleY };
  };

  const handleMouseDown = (e: React.MouseEvent) => {
    if (tool === 'text') {
      const pos = getCanvasCoords(e);
      const text = prompt('Enter text:');
      if (text) {
        const action: DrawAction = { tool: 'text', color, lineWidth, points: [pos], text, fontSize: lineWidth * 6 + 10 };
        setActions([...actions, action]);
        setUndoneActions([]);
      }
      return;
    }
    setIsDrawing(true);
    setCurrentPoints([getCanvasCoords(e)]);
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    if (!isDrawing) return;
    const coords = getCanvasCoords(e);
    const newPoints = [...currentPoints, coords];
    setCurrentPoints(newPoints);

    // Live preview
    const canvas = canvasRef.current;
    const img = imgRef.current;
    if (!canvas || !img) return;
    const ctx = canvas.getContext('2d')!;
    ctx.drawImage(img, 0, 0);
    for (const a of actions) drawAction(ctx, a);
    drawAction(ctx, { tool, color, lineWidth, points: newPoints });
  };

  const handleMouseUp = () => {
    if (!isDrawing) return;
    setIsDrawing(false);
    if (currentPoints.length >= 2) {
      const action: DrawAction = { tool, color, lineWidth, points: currentPoints };
      setActions([...actions, action]);
      setUndoneActions([]);
    }
    setCurrentPoints([]);
  };

  const undo = () => {
    if (actions.length === 0) return;
    const last = actions[actions.length - 1];
    setActions(actions.slice(0, -1));
    setUndoneActions([...undoneActions, last]);
  };

  const redo = () => {
    if (undoneActions.length === 0) return;
    const last = undoneActions[undoneActions.length - 1];
    setUndoneActions(undoneActions.slice(0, -1));
    setActions([...actions, last]);
  };

  const copyToClipboard = async () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    try {
      const blob = await new Promise<Blob | null>(resolve => canvas.toBlob(resolve, 'image/png'));
      if (blob) {
        await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]);
      }
    } catch { /* clipboard API may not be available */ }
  };

  const saveAsFile = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const link = document.createElement('a');
    const timestamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
    link.download = `Screenshot_${timestamp}.png`;
    link.href = canvas.toDataURL('image/png');
    link.click();
  };

  // Keyboard shortcuts
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.ctrlKey && e.key === 'z' && !e.shiftKey) { e.preventDefault(); undo(); }
      if (e.ctrlKey && e.key === 'z' && e.shiftKey) { e.preventDefault(); redo(); }
      if (e.ctrlKey && e.key === 'y') { e.preventDefault(); redo(); }
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [actions, undoneActions]);

  const tools: { id: EditorTool; label: string; icon: React.ReactNode }[] = [
    { id: 'arrow', label: 'Arrow', icon: <svg viewBox="0 0 20 20"><path d="M4 16L16 4M16 4l-5 1M16 4l-1 5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" fill="none"/></svg> },
    { id: 'rect', label: 'Rectangle', icon: <svg viewBox="0 0 20 20"><rect x="3" y="5" width="14" height="10" rx="1" fill="none" stroke="currentColor" strokeWidth="1.5"/></svg> },
    { id: 'ellipse', label: 'Ellipse', icon: <svg viewBox="0 0 20 20"><ellipse cx="10" cy="10" rx="7" ry="5" fill="none" stroke="currentColor" strokeWidth="1.5"/></svg> },
    { id: 'draw', label: 'Draw', icon: <svg viewBox="0 0 20 20"><path d="M3 17l1.5-5L14 2.5 17.5 6 8 15.5 3 17z" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round"/></svg> },
    { id: 'text', label: 'Text', icon: <svg viewBox="0 0 20 20"><path d="M5 4h10M10 4v12M7 16h6" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/></svg> },
    { id: 'blur', label: 'Blur', icon: <svg viewBox="0 0 20 20"><rect x="3" y="3" width="14" height="14" rx="2" fill="none" stroke="currentColor" strokeWidth="1.3"/><path d="M6 6h2v2H6zM10 6h2v2h-2zM14 6h0M6 10h2v2H6zM10 10h2v2h-2zM6 14h2v0H6z" fill="currentColor" opacity="0.4"/></svg> },
    { id: 'highlight', label: 'Highlight', icon: <svg viewBox="0 0 20 20"><path d="M3 14h14" stroke="#ffff00" strokeWidth="4" strokeLinecap="round" opacity="0.6"/><path d="M4 10h12M4 7h10" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round"/></svg> },
  ];

  return (
    <div className="screenshot-editor">
      <div className="screenshot-editor-toolbar">
        {tools.map(t => (
          <button
            key={t.id}
            className={`screenshot-tool-btn ${tool === t.id ? 'screenshot-tool-btn--active' : ''}`}
            onClick={() => setTool(t.id)}
            title={t.label}
          >{t.icon}</button>
        ))}

        <div className="screenshot-toolbar-sep" />

        <input type="color" className="screenshot-color-picker" value={color} onChange={e => setColor(e.target.value)} title="Color" />
        <input type="range" className="screenshot-line-width" min="1" max="10" value={lineWidth} onChange={e => setLineWidth(Number(e.target.value))} title="Line width" />

        <div className="screenshot-toolbar-sep" />

        <button className="screenshot-tool-btn" onClick={undo} title="Undo (Ctrl+Z)">
          <svg viewBox="0 0 20 20"><path d="M4 8l4-4M4 8l4 4M5 8h8a4 4 0 0 1 0 8H10" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" fill="none"/></svg>
        </button>
        <button className="screenshot-tool-btn" onClick={redo} title="Redo (Ctrl+Shift+Z)">
          <svg viewBox="0 0 20 20"><path d="M16 8l-4-4M16 8l-4 4M15 8H7a4 4 0 0 0 0 8h3" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" fill="none"/></svg>
        </button>
      </div>

      <div className="screenshot-editor-canvas-container" ref={containerRef}>
        <canvas
          ref={canvasRef}
          className="screenshot-editor-canvas"
          onMouseDown={handleMouseDown}
          onMouseMove={handleMouseMove}
          onMouseUp={handleMouseUp}
          onMouseLeave={handleMouseUp}
          style={{ cursor: tool === 'text' ? 'text' : 'crosshair' }}
        />
      </div>

      <div className="screenshot-editor-actions">
        <button className="screenshot-action-btn screenshot-action-btn--danger" onClick={onClose}>
          Discard
        </button>
        <div className="screenshot-editor-actions-spacer" />
        <button className="screenshot-action-btn screenshot-action-btn--secondary" onClick={copyToClipboard}>
          <svg width="14" height="14" viewBox="0 0 16 16"><rect x="5" y="5" width="9" height="9" rx="1" fill="none" stroke="currentColor" strokeWidth="1.3"/><path d="M11 5V3a1 1 0 0 0-1-1H3a1 1 0 0 0-1 1v7a1 1 0 0 0 1 1h2" stroke="currentColor" strokeWidth="1.3" fill="none"/></svg>
          Copy to clipboard
        </button>
        <button className="screenshot-action-btn screenshot-action-btn--primary" onClick={saveAsFile}>
          <svg width="14" height="14" viewBox="0 0 16 16"><path d="M8 2v8m0 0l-3-3m3 3l3-3M2 12v2h12v-2" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" fill="none"/></svg>
          Save as PNG
        </button>
      </div>
    </div>
  );
};
