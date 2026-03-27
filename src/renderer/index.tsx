import React from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';
import './styles/global.css';

// Global error handler to catch unhandled errors
window.onerror = (msg, src, line, col, err) => {
  const el = document.getElementById('nova-error');
  if (el) {
    el.style.display = 'block';
    el.textContent = `Error: ${msg} at ${src}:${line}:${col}`;
  }
  console.error('Global error:', msg, err);
};

window.onunhandledrejection = (e) => {
  console.error('Unhandled rejection:', e.reason);
};

// Error Boundary Component
class ErrorBoundary extends React.Component<{children: React.ReactNode}, {hasError: boolean; error: string}> {
  constructor(props: any) {
    super(props);
    this.state = { hasError: false, error: '' };
  }
  static getDerivedStateFromError(error: Error) {
    return { hasError: true, error: error.message + '\n' + error.stack };
  }
  render() {
    if (this.state.hasError) {
      return (
        <div style={{ padding: 40, color: '#ff4444', background: '#1e1e1e', height: '100vh', fontFamily: 'monospace', whiteSpace: 'pre-wrap', overflow: 'auto' }}>
          <h1 style={{ color: '#ff6666' }}>NovaBrowser crashed</h1>
          <p style={{ marginTop: 16 }}>{this.state.error}</p>
        </div>
      );
    }
    return this.props.children;
  }
}

const container = document.getElementById('root');
if (container) {
  const root = createRoot(container);
  root.render(
    <ErrorBoundary>
      <App />
    </ErrorBoundary>
  );
}
