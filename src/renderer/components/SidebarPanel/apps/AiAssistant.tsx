import React, { useState, useRef, useEffect, useCallback } from 'react';
import { useBrowserStore } from '../../../store/browserStore';
import { isInternalPage } from '../../../utils/url';
import './AiAssistant.css';

interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: number;
}

interface AiConfig {
  provider: 'openai' | 'ollama' | 'none';
  apiKey: string;
  model: string;
  ollamaUrl: string;
}

const DEFAULT_CONFIG: AiConfig = {
  provider: 'openai',
  apiKey: '',
  model: 'gpt-3.5-turbo',
  ollamaUrl: 'http://localhost:11434',
};

const loadConfig = (): AiConfig => {
  try {
    const data = localStorage.getItem('nova-ai-config');
    return data ? { ...DEFAULT_CONFIG, ...JSON.parse(data) } : DEFAULT_CONFIG;
  } catch { return DEFAULT_CONFIG; }
};

const saveConfig = (config: AiConfig) => {
  try { localStorage.setItem('nova-ai-config', JSON.stringify(config)); } catch {}
};

const loadHistory = (): ChatMessage[] => {
  try {
    const data = localStorage.getItem('nova-ai-history');
    return data ? JSON.parse(data) : [];
  } catch { return []; }
};

const saveHistory = (messages: ChatMessage[]) => {
  try { localStorage.setItem('nova-ai-history', JSON.stringify(messages.slice(-100))); } catch {}
};

// Simple markdown renderer
const renderMarkdown = (text: string): string => {
  let html = text
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    // Code blocks
    .replace(/```(\w*)\n([\s\S]*?)```/g, '<pre><code>$2</code></pre>')
    // Inline code
    .replace(/`([^`]+)`/g, '<code>$1</code>')
    // Bold
    .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
    // Italic
    .replace(/\*(.+?)\*/g, '<em>$1</em>')
    // Unordered lists
    .replace(/^- (.+)$/gm, '<li>$1</li>')
    // Ordered lists
    .replace(/^\d+\. (.+)$/gm, '<li>$1</li>')
    // Line breaks
    .replace(/\n/g, '<br/>');
  
  // Wrap consecutive <li> in <ul>
  html = html.replace(/(<li>.*?<\/li>(<br\/>)?)+/g, (match) => {
    return '<ul>' + match.replace(/<br\/>/g, '') + '</ul>';
  });
  
  return html;
};

async function callOpenAI(messages: { role: string; content: string }[], config: AiConfig): Promise<string> {
  if (!config.apiKey) throw new Error('API key not set. Go to AI settings to add your OpenAI API key.');
  
  const response = await fetch('https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${config.apiKey}`,
    },
    body: JSON.stringify({
      model: config.model,
      messages,
      max_tokens: 2048,
      temperature: 0.7,
    }),
  });
  
  if (!response.ok) {
    const err = await response.json().catch(() => ({}));
    throw new Error(err.error?.message || `API error: ${response.status}`);
  }
  
  const data = await response.json();
  return data.choices?.[0]?.message?.content || 'No response';
}

async function callOllama(messages: { role: string; content: string }[], config: AiConfig): Promise<string> {
  const response = await fetch(`${config.ollamaUrl}/api/chat`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      model: config.model || 'llama2',
      messages,
      stream: false,
    }),
  });
  
  if (!response.ok) throw new Error(`Ollama error: ${response.status}. Is Ollama running?`);
  
  const data = await response.json();
  return data.message?.content || 'No response';
}

function basicSummarize(text: string): string {
  const sentences = text.split(/[.!?]+/).filter(s => s.trim().length > 20);
  if (sentences.length === 0) return 'Could not extract meaningful content from the page.';
  const summary = sentences.slice(0, 5).map(s => s.trim()).join('. ') + '.';
  return `**Page Summary (offline mode):**\n\n${summary}\n\n*Note: For better AI responses, configure an API key in AI settings.*`;
}

async function sendMessage(
  userMsg: string,
  history: ChatMessage[],
  config: AiConfig,
): Promise<string> {
  const messages = history.slice(-10).map(m => ({ role: m.role, content: m.content }));
  messages.push({ role: 'user', content: userMsg });
  
  if (config.provider === 'openai') return callOpenAI(messages, config);
  if (config.provider === 'ollama') return callOllama(messages, config);
  
  // Fallback: basic offline mode
  if (userMsg.toLowerCase().includes('summar')) return basicSummarize(userMsg);
  return 'AI is in offline mode. Configure an API key in settings for full AI capabilities.\n\nI can still help with basic page summarization.';
}

export const AiAssistant: React.FC = () => {
  const [messages, setMessages] = useState<ChatMessage[]>(loadHistory);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [config, setConfig] = useState<AiConfig>(loadConfig);
  const [showConfig, setShowConfig] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const updateConfig = useCallback((updates: Partial<AiConfig>) => {
    const newConfig = { ...config, ...updates };
    setConfig(newConfig);
    saveConfig(newConfig);
  }, [config]);

  const handleSend = useCallback(async (text?: string) => {
    const msg = (text || input).trim();
    if (!msg || isLoading) return;
    
    setInput('');
    const userMessage: ChatMessage = {
      id: Date.now().toString(),
      role: 'user',
      content: msg,
      timestamp: Date.now(),
    };
    
    const newMessages = [...messages, userMessage];
    setMessages(newMessages);
    setIsLoading(true);
    
    try {
      const response = await sendMessage(msg, messages, config);
      const aiMessage: ChatMessage = {
        id: (Date.now() + 1).toString(),
        role: 'assistant',
        content: response,
        timestamp: Date.now(),
      };
      const updated = [...newMessages, aiMessage];
      setMessages(updated);
      saveHistory(updated);
    } catch (err: any) {
      const errorMessage: ChatMessage = {
        id: (Date.now() + 1).toString(),
        role: 'assistant',
        content: `**Error:** ${err.message || 'Failed to get response'}`,
        timestamp: Date.now(),
      };
      const updated = [...newMessages, errorMessage];
      setMessages(updated);
      saveHistory(updated);
    }
    
    setIsLoading(false);
  }, [input, isLoading, messages, config]);

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const getPageContent = (): string => {
    // This would need webview.executeJavaScript in real implementation
    // For now we return a placeholder indicating the feature
    const tab = useBrowserStore.getState().getActiveTab();
    if (!tab || isInternalPage(tab.url)) return '';
    return `[Content from: ${tab.title} - ${tab.url}]`;
  };

  const handlePageAction = (action: string) => {
    const tab = useBrowserStore.getState().getActiveTab();
    if (!tab || isInternalPage(tab.url)) return;
    
    const pageInfo = `Page: "${tab.title}"\nURL: ${tab.url}`;
    
    switch (action) {
      case 'summarize':
        handleSend(`Summarize this page concisely:\n${pageInfo}`);
        break;
      case 'explain':
        handleSend(`Explain this page simply, like I'm 12 years old:\n${pageInfo}`);
        break;
      case 'keypoints':
        handleSend(`Extract the key points as bullet points from:\n${pageInfo}`);
        break;
    }
  };

  const clearChat = () => {
    setMessages([]);
    saveHistory([]);
  };

  const copyMessage = (content: string) => {
    navigator.clipboard.writeText(content).catch(() => {});
  };

  if (showConfig) {
    return (
      <div className="ai-container">
        <div className="ai-config">
          <label>AI Provider</label>
          <select value={config.provider} onChange={e => updateConfig({ provider: e.target.value as any })}>
            <option value="openai">OpenAI (API Key)</option>
            <option value="ollama">Ollama (Local)</option>
            <option value="none">Offline (Basic)</option>
          </select>
          
          {config.provider === 'openai' && (
            <>
              <label>API Key</label>
              <input type="password" value={config.apiKey} onChange={e => updateConfig({ apiKey: e.target.value })} placeholder="sk-..." />
              <label>Model</label>
              <select value={config.model} onChange={e => updateConfig({ model: e.target.value })}>
                <option value="gpt-3.5-turbo">GPT-3.5 Turbo</option>
                <option value="gpt-4">GPT-4</option>
                <option value="gpt-4-turbo-preview">GPT-4 Turbo</option>
              </select>
            </>
          )}
          
          {config.provider === 'ollama' && (
            <>
              <label>Ollama URL</label>
              <input value={config.ollamaUrl} onChange={e => updateConfig({ ollamaUrl: e.target.value })} placeholder="http://localhost:11434" />
              <label>Model</label>
              <input value={config.model} onChange={e => updateConfig({ model: e.target.value })} placeholder="llama2, mistral, etc." />
            </>
          )}
          
          <button className="ai-action-btn" onClick={() => setShowConfig(false)} style={{ alignSelf: 'flex-start', marginTop: 8 }}>
            ← Back to chat
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="ai-container">
      {/* Quick actions */}
      <div className="ai-actions">
        <button className="ai-action-btn" onClick={() => handlePageAction('summarize')}>
          <svg width="12" height="12" viewBox="0 0 16 16"><rect x="2" y="2" width="12" height="12" rx="2" fill="none" stroke="currentColor" strokeWidth="1.3"/><path d="M5 5h6M5 8h6M5 11h3" stroke="currentColor" strokeWidth="1.1" strokeLinecap="round"/></svg>
          Summarize
        </button>
        <button className="ai-action-btn" onClick={() => handlePageAction('explain')}>
          <svg width="12" height="12" viewBox="0 0 16 16"><circle cx="8" cy="8" r="6" fill="none" stroke="currentColor" strokeWidth="1.3"/><path d="M6 6.5a2 2 0 0 1 4 0c0 1-1.5 1.2-1.5 2.5M8 12v.5" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round"/></svg>
          Explain
        </button>
        <button className="ai-action-btn" onClick={() => handlePageAction('keypoints')}>
          <svg width="12" height="12" viewBox="0 0 16 16"><path d="M4 4h8M4 8h8M4 12h8" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round"/><circle cx="2" cy="4" r="1" fill="currentColor"/><circle cx="2" cy="8" r="1" fill="currentColor"/><circle cx="2" cy="12" r="1" fill="currentColor"/></svg>
          Key points
        </button>
        <button className="ai-action-btn" onClick={() => setShowConfig(true)} title="AI Settings">
          <svg width="12" height="12" viewBox="0 0 16 16"><circle cx="8" cy="8" r="3" fill="none" stroke="currentColor" strokeWidth="1.2"/><path d="M8 1v3M8 12v3M1 8h3M12 8h3" stroke="currentColor" strokeWidth="1.1" strokeLinecap="round"/></svg>
        </button>
        {messages.length > 0 && (
          <button className="ai-action-btn" onClick={clearChat} title="Clear chat">
            <svg width="12" height="12" viewBox="0 0 16 16"><path d="M4 5h8l-.7 9H4.7L4 5zM6 5V3h4v2M2 5h12" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" fill="none"/></svg>
          </button>
        )}
      </div>
      
      {/* Messages */}
      {messages.length === 0 ? (
        <div className="ai-empty">
          <svg viewBox="0 0 48 48"><path d="M24 4L8 12v12c0 10 6.8 19 16 22 9.2-3 16-12 16-22V12L24 4z" fill="none" stroke="currentColor" strokeWidth="2"/><path d="M18 24l4 4 8-8" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" fill="none"/></svg>
          <div className="ai-empty-title">AI Assistant</div>
          <div className="ai-empty-text">
            Ask me anything, or use the quick actions above to analyze the current page.
            {config.provider === 'none' && <><br/><br/>Configure an API key in settings for full AI capabilities.</>}
          </div>
        </div>
      ) : (
        <div className="ai-messages">
          {messages.map(msg => (
            <div key={msg.id} className={`ai-message ai-message--${msg.role === 'user' ? 'user' : 'ai'}`}>
              {msg.role === 'assistant' ? (
                <>
                  <div dangerouslySetInnerHTML={{ __html: renderMarkdown(msg.content) }} />
                  <button className="ai-message-copy" onClick={() => copyMessage(msg.content)} title="Copy">
                    <svg width="12" height="12" viewBox="0 0 16 16"><rect x="5" y="5" width="9" height="9" rx="1" fill="none" stroke="currentColor" strokeWidth="1.3"/><path d="M11 5V3a1 1 0 0 0-1-1H3a1 1 0 0 0-1 1v7a1 1 0 0 0 1 1h2" stroke="currentColor" strokeWidth="1.3" fill="none"/></svg>
                  </button>
                </>
              ) : msg.content}
            </div>
          ))}
          {isLoading && (
            <div className="ai-message ai-message--thinking">
              <div className="ai-dot" /><div className="ai-dot" /><div className="ai-dot" />
            </div>
          )}
          <div ref={messagesEndRef} />
        </div>
      )}
      
      {/* Input */}
      <div className="ai-input-area">
        <textarea
          ref={inputRef}
          className="ai-input"
          value={input}
          onChange={e => setInput(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder="Ask AI anything..."
          rows={1}
        />
        <button className="ai-send-btn" onClick={() => handleSend()} disabled={!input.trim() || isLoading}>
          <svg width="16" height="16" viewBox="0 0 16 16"><path d="M2 8l12-6-4 14-3-5-5-3z" fill="currentColor"/></svg>
        </button>
      </div>
    </div>
  );
};
