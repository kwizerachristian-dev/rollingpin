import React, { useEffect, useRef, useState } from 'react';

/* ================================================================== */
/*  Winnie Super AI Copilot — Redesigned UI/UX                        */
/*  • Warm bakery-gradient header with frosted glass panel            */
/*  • NEW: Fullscreen toggle (header button, Esc to exit)            */
/*  • Animated typing indicator, quick-action chips, auto-scroll      */
/* ================================================================== */

export interface WinnieMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
}

interface WinnieCopilotProps {
  onSendMessage?: (text: string) => void | Promise<void>;
  initialMessages?: WinnieMessage[];
}

const QUICK_ACTIONS = [
  'Sales analytics',
  'Low stock report',
  'Recent orders',
  'Manage website pages',
];

const WinnieCopilot: React.FC<WinnieCopilotProps> = ({
  onSendMessage,
  initialMessages = [],
}) => {
  const [open, setOpen] = useState(false);
  const [fullscreen, setFullscreen] = useState(false);
  const [input, setInput] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const [messages, setMessages] = useState<WinnieMessage[]>(
    initialMessages.length > 0
      ? initialMessages
      : [
          {
            id: 'welcome',
            role: 'assistant',
            content:
              "Hello! I'm Winnie, your Super AI Copilot. Ask me for live analytics or tell me to manage products, orders, pages, and more.",
          },
        ]
  );

  const scrollRef = useRef<HTMLDivElement>(null);

  /* Auto-scroll to latest message */
  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, isTyping, open, fullscreen]);

  /* Esc exits fullscreen; body scroll lock while fullscreen */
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

  const send = (text: string) => {
    const trimmed = text.trim();
    if (!trimmed) return;
    const userMsg: WinnieMessage = {
      id: `u-${Date.now()}`,
      role: 'user',
      content: trimmed,
    };
    setMessages((prev) => [...prev, userMsg]);
    setInput('');
    setIsTyping(true);

    Promise.resolve(onSendMessage ? onSendMessage(trimmed) : undefined)
      .catch(() => undefined)
      .finally(() => setIsTyping(false));
  };

  const appendAssistantMessage = (content: string) => {
    setMessages((prev) => [
      ...prev,
      { id: `a-${Date.now()}`, role: 'assistant', content },
    ]);
  };

  /* ---------------- styles ---------------- */
  const headerStyle: React.CSSProperties = {
    background: 'linear-gradient(135deg, #f59e0b 0%, #ea580c 100%)',
    color: '#fff',
    padding: '14px 18px',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderTopLeftRadius: fullscreen ? 0 : 18,
    borderTopRightRadius: fullscreen ? 0 : 18,
  };

  const panelStyle: React.CSSProperties = {
    position: fullscreen ? 'fixed' : 'absolute',
    top: fullscreen ? 0 : undefined,
    left: fullscreen ? 0 : undefined,
    right: fullscreen ? 0 : undefined,
    bottom: fullscreen ? 0 : undefined,
    width: fullscreen ? '100vw' : 380,
    height: fullscreen ? '100vh' : 560,
    maxHeight: fullscreen ? '100vh' : '75vh',
    background: 'rgba(15, 15, 20, 0.92)',
    backdropFilter: 'blur(14px)',
    border: '1px solid rgba(255,255,255,0.12)',
    borderRadius: fullscreen ? 0 : 20,
    boxShadow: '0 24px 64px rgba(0,0,0,0.45)',
    display: 'flex',
    flexDirection: 'column',
    overflow: 'hidden',
    zIndex: 9999,
  };

  const bubbleStyle = (role: 'user' | 'assistant'): React.CSSProperties =>
    role === 'user'
      ? {
          alignSelf: 'flex-end',
          background: 'linear-gradient(135deg, #f59e0b, #ea580c)',
          color: '#fff',
          borderRadius: '16px 16px 4px 16px',
        }
      : {
          alignSelf: 'flex-start',
          background: 'rgba(255,255,255,0.08)',
          color: '#f3f4f6',
          border: '1px solid rgba(255,255,255,0.08)',
          borderRadius: '16px 16px 16px 4px',
        };

  /* ---------------- render ---------------- */
  return (
    <div
      style={{
        position: 'fixed',
        bottom: 24,
        right: 24,
        zIndex: 9998,
        fontFamily: "'Inter', system-ui, sans-serif",
      }}
    >
      {/* Launcher */}
      {!open && (
        <button
          onClick={() => setOpen(true)}
          aria-label="Open Winnie AI Copilot"
          style={{
            width: 64,
            height: 64,
            borderRadius: '50%',
            border: 'none',
            cursor: 'pointer',
            background: 'linear-gradient(135deg, #f59e0b, #ea580c)',
            color: '#fff',
            fontSize: 28,
            boxShadow: '0 12px 32px rgba(234,88,12,0.45)',
          }}
        >
          🧁
        </button>
      )}

      {/* Panel */}
      {open && (
        <div style={panelStyle}>
          {/* Header */}
          <div style={headerStyle}>
            <div>
              <div style={{ fontWeight: 700, fontSize: 15 }}>
                Winnie Super AI Copilot
              </div>
              <div style={{ fontSize: 11, opacity: 0.9 }}>
                Rolling Pin Bakery &amp; Atelier
              </div>
            </div>
            <div style={{ display: 'flex', gap: 8 }}>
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
                onClick={() => {
                  setOpen(false);
                  setFullscreen(false);
                }}
                aria-label="Close copilot"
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
                ✕
              </button>
            </div>
          </div>

          {/* Messages */}
          <div
            ref={scrollRef}
            style={{
              flex: 1,
              overflowY: 'auto',
              padding: '16px 14px',
              display: 'flex',
              flexDirection: 'column',
              gap: 10,
            }}
          >
            {messages.map((m) => (
              <div
                key={m.id}
                style={{
                  ...bubbleStyle(m.role),
                  maxWidth: '82%',
                  padding: '10px 14px',
                  fontSize: 13.5,
                  lineHeight: 1.5,
                  whiteSpace: 'pre-wrap',
                }}
              >
                {m.content}
              </div>
            ))}

            {isTyping && (
              <div
                style={{
                  ...bubbleStyle('assistant'),
                  padding: '12px 16px',
                  display: 'flex',
                  gap: 5,
                }}
              >
                <Dot delay="0s" />
                <Dot delay="0.15s" />
                <Dot delay="0.3s" />
              </div>
            )}
          </div>

          {/* Quick actions */}
          <div
            style={{
              display: 'flex',
              gap: 6,
              padding: '0 14px 10px',
              flexWrap: 'wrap',
            }}
          >
            {QUICK_ACTIONS.map((qa) => (
              <button
                key={qa}
                onClick={() => send(qa)}
                style={{
                  background: 'rgba(245,158,11,0.15)',
                  color: '#fbbf24',
                  border: '1px solid rgba(245,158,11,0.35)',
                  borderRadius: 999,
                  padding: '5px 12px',
                  fontSize: 11.5,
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
            style={{
              display: 'flex',
              gap: 8,
              padding: '12px 14px 16px',
              borderTop: '1px solid rgba(255,255,255,0.08)',
            }}
          >
            <input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask Winnie anything…"
              style={{
                flex: 1,
                background: 'rgba(255,255,255,0.08)',
                border: '1px solid rgba(255,255,255,0.12)',
                borderRadius: 12,
                padding: '10px 14px',
                color: '#f3f4f6',
                fontSize: 13.5,
                outline: 'none',
              }}
            />
            <button
              type="submit"
              aria-label="Send message"
              style={{
                width: 42,
                height: 42,
                borderRadius: 12,
                border: 'none',
                cursor: 'pointer',
                background: 'linear-gradient(135deg, #f59e0b, #ea580c)',
                color: '#fff',
                fontSize: 16,
              }}
            >
              ➤
            </button>
          </form>
        </div>
      )}
    </div>
  );
};

/* Animated typing dot */
const Dot: React.FC<{ delay: string }> = ({ delay }) => (
  <span
    style={{
      width: 7,
      height: 7,
      borderRadius: '50%',
      background: '#fbbf24',
      display: 'inline-block',
      animation: `winnieBounce 1s infinite ${delay}`,
    }}
  />
);

export default WinnieCopilot;
