import React, { useEffect, useRef, useState } from 'react';

export interface WinnieMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
}

export interface WinnieCopilotProps {
  onSendMessage?: (text: string) => void | Promise<void>;
  initialMessages?: WinnieMessage[];
  title?: string;
}

const QUICK_ACTIONS = [
  'Sales analytics',
  'Low stock report',
  'Recent orders',
  'Manage pages',
];

const WinnieCopilot: React.FC<WinnieCopilotProps> = ({
  onSendMessage,
  initialMessages = [],
  title = 'Winnie Super AI Copilot',
}) => {
  const [open, setOpen] = useState(false);
  const [fullscreen, setFullscreen] = useState(false);
  const [input, setInput] = useState('');
  const [typing, setTyping] = useState(false);
  const [messages, setMessages] = useState<WinnieMessage[]>(initialMessages);
  const scrollRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const uid = () => Math.random().toString(36).slice(2, 10);

  // Auto-scroll to latest message
  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, typing, open]);

  // Esc exits fullscreen; lock body scroll while fullscreen
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && fullscreen) setFullscreen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [fullscreen]);

  useEffect(() => {
    document.body.style.overflow = fullscreen ? 'hidden' : '';
    return () => {
      document.body.style.overflow = '';
    };
  }, [fullscreen]);

  const send = async (text: string) => {
    const trimmed = text.trim();
    if (!trimmed) return;
    const userMsg: WinnieMessage = { id: uid(), role: 'user', content: trimmed };
    setMessages((prev) => [...prev, userMsg]);
    setInput('');
    setTyping(true);
    try {
      if (onSendMessage) {
        await onSendMessage(trimmed);
      } else {
        await new Promise((r) => setTimeout(r, 900));
        setMessages((prev) => [
          ...prev,
          {
            id: uid(),
            role: 'assistant',
            content: 'Got it — I am connected to your live store snapshot. Ask me about orders, stock, pages, or promotions.',
          },
        ]);
      }
    } finally {
      setTyping(false);
    }
  };

  if (!open) {
    return (
      <button
        onClick={() => setOpen(true)}
        aria-label="Open Winnie AI Copilot"
        style={{
          position: 'fixed',
          bottom: 24,
          right: 24,
          zIndex: 9999,
          width: 64,
          height: 64,
          borderRadius: '50%',
          border: 'none',
          cursor: 'pointer',
          background: 'linear-gradient(135deg, #f59e0b, #ea580c)',
          color: '#fff',
          fontSize: 28,
          boxShadow: '0 10px 30px rgba(234,88,12,0.45)',
        }}
      >
        🧁
      </button>
    );
  }

  return (
    <div
      style={{
        position: 'fixed',
        bottom: fullscreen ? 0 : 24,
        right: fullscreen ? 0 : 24,
        width: fullscreen ? '100vw' : 400,
        height: fullscreen ? '100vh' : 600,
        maxHeight: fullscreen ? '100vh' : 'calc(100vh - 48px)',
        zIndex: 9999,
        display: 'flex',
        flexDirection: 'column',
        borderRadius: fullscreen ? 0 : 20,
        overflow: 'hidden',
        background: 'rgba(17,17,17,0.92)',
        backdropFilter: 'blur(18px)',
        border: '1px solid rgba(255,255,255,0.12)',
        boxShadow: fullscreen ? 'none' : '0 24px 60px rgba(0,0,0,0.5)',
        fontFamily: 'system-ui, -apple-system, sans-serif',
        color: '#f5f5f5',
        transition: 'all 0.25s ease',
      }}
    >
      {/* Header */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: 10,
          padding: '14px 16px',
          background: 'linear-gradient(135deg, #f59e0b, #ea580c)',
          flexShrink: 0,
        }}
      >
        <span style={{ fontSize: 22 }}>🧁</span>
        <div style={{ flex: 1, fontWeight: 700, fontSize: 15 }}>{title}</div>
        <button
          onClick={() => setFullscreen((f) => !f)}
          aria-label={fullscreen ? 'Exit fullscreen' : 'Enter fullscreen'}
          title={fullscreen ? 'Exit fullscreen (Esc)' : 'Fullscreen'}
          style={{
            background: 'rgba(255,255,255,0.2)',
            border: 'none',
            color: '#fff',
            borderRadius: 8,
            width: 32,
            height: 32,
            cursor: 'pointer',
            fontSize: 14,
          }}
        >
          {fullscreen ? '⤡' : '⤢'}
        </button>
        <button
          onClick={() => { setOpen(false); setFullscreen(false); }}
          aria-label="Close copilot"
          style={{
            background: 'rgba(255,255,255,0.2)',
            border: 'none',
            color: '#fff',
            borderRadius: 8,
            width: 32,
            height: 32,
            cursor: 'pointer',
            fontSize: 16,
          }}
        >
          ✕
        </button>
      </div>

      {/* Messages */}
      <div
        ref={scrollRef}
        style={{
          flex: 1,
          overflowY: 'auto',
          padding: 16,
          display: 'flex',
          flexDirection: 'column',
          gap: 10,
        }}
      >
        {messages.length === 0 && (
          <div style={{ color: '#a3a3a3', fontSize: 13, textAlign: 'center', marginTop: 24 }}>
            Hi! I am Winnie — your bakery operations copilot. Ask me anything.
          </div>
        )}
        {messages.map((m) => (
          <div
            key={m.id}
            style={{
              alignSelf: m.role === 'user' ? 'flex-end' : 'flex-start',
              maxWidth: '80%',
              padding: '10px 14px',
              borderRadius: 16,
              fontSize: 14,
              lineHeight: 1.5,
              background:
                m.role === 'user'
                  ? 'linear-gradient(135deg, #f59e0b, #ea580c)'
                  : 'rgba(255,255,255,0.08)',
              color: m.role === 'user' ? '#fff' : '#e5e5e5',
              borderBottomRightRadius: m.role === 'user' ? 4 : 16,
              borderBottomLeftRadius: m.role === 'user' ? 16 : 4,
            }}
          >
            {m.content}
          </div>
        ))}
        {typing && (
          <div style={{ alignSelf: 'flex-start', display: 'flex', gap: 4, padding: '10px 14px' }}>
            {[0, 1, 2].map((i) => (
              <span
                key={i}
                style={{
                  width: 7,
                  height: 7,
                  borderRadius: '50%',
                  background: '#f59e0b',
                  display: 'inline-block',
                  animation: `winnieBounce 1s ${i * 0.15}s infinite`,
                }}
              />
            ))}
          </div>
        )}
      </div>

      {/* Quick actions */}
      <div
        style={{
          display: 'flex',
          gap: 8,
          padding: '0 16px 10px',
          flexWrap: 'wrap',
          flexShrink: 0,
        }}
      >
        {QUICK_ACTIONS.map((qa) => (
          <button
            key={qa}
            onClick={() => send(qa)}
            style={{
              background: 'rgba(245,158,11,0.15)',
              border: '1px solid rgba(245,158,11,0.4)',
              color: '#fbbf24',
              borderRadius: 999,
              padding: '6px 12px',
              fontSize: 12,
              cursor: 'pointer',
            }}
          >
            {qa}
          </button>
        ))}
      </div>

      {/* Input */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          send(input);
        }}
        style={{ display: 'flex', gap: 8, padding: '12px 16px 16px', flexShrink: 0 }}
      >
        <input
          ref={inputRef}
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Ask Winnie anything…"
          style={{
            flex: 1,
            background: 'rgba(255,255,255,0.08)',
            border: '1px solid rgba(255,255,255,0.15)',
            borderRadius: 12,
            padding: '10px 14px',
            color: '#f5f5f5',
            fontSize: 14,
            outline: 'none',
          }}
        />
        <button
          type="submit"
          aria-label="Send message"
          style={{
            background: 'linear-gradient(135deg, #f59e0b, #ea580c)',
            border: 'none',
            color: '#fff',
            borderRadius: 12,
            width: 44,
            cursor: 'pointer',
            fontSize: 16,
          }}
        >
          ➤
        </button>
      </form>

      <style>{`
        @keyframes winnieBounce {
          0%, 100% { transform: translateY(0); opacity: 0.5; }
          50% { transform: translateY(-5px); opacity: 1; }
        }
        @media (max-width: 640px) {
          /* Mobile: panel takes full width when open */
        }
      `}</style>
    </div>
  );
};

export default WinnieCopilot;
