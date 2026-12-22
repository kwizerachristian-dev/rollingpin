import React, { useEffect, useRef, useState, useCallback } from 'react';

/* ================================================================== */
/*  Winnie Super AI Copilot — Redesigned UI/UX                        */
/*  • Warm bakery-gradient header with frosted glass panel           */
/*  • NEW: Fullscreen toggle (header button, Esc to exit)             */
/*  • Animated typing indicator, quick-action chips, auto-scroll     */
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
  'Manage pages',
];

const WELCOME: WinnieMessage = {
  id: 'winnie-welcome',
  role: 'assistant',
  content:
    "Hello! I'm Winnie, your Super AI Copilot. Ask me for live order and inventory analytics, or instruct me to create, edit, or delete products, adjust stock and prices, update orders, launch promotions, or edit and publish website pages.",
};

export default function WinnieCopilot({
  onSendMessage,
  initialMessages,
}: WinnieCopilotProps) {
  const [open, setOpen] = useState(false);
  const [fullscreen, setFullscreen] = useState(false);
  const [input, setInput] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const [messages, setMessages] = useState<WinnieMessage[]>(
    initialMessages && initialMessages.length > 0 ? initialMessages : [WELCOME]
  );

  const scrollRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  /* Auto-scroll to newest message */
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

  const send = useCallback(
    async (text: string) => {
      const trimmed = text.trim();
      if (!trimmed || isTyping) return;
      const userMsg: WinnieMessage = {
        id: `u-${Date.now()}`,
        role: 'user',
        content: trimmed,
      };
      setMessages((prev) => [...prev, userMsg]);
      setInput('');
      setIsTyping(true);
      try {
        if (onSendMessage) {
          await onSendMessage(trimmed);
        } else {
          await new Promise((r) => setTimeout(r, 700));
          setMessages((prev) => [
            ...prev,
            {
              id: `a-${Date.now()}`,
              role: 'assistant',
              content:
                "Got it! I've noted your request. Connect me to the admin API to execute live actions.",
            },
          ]);
        }
      } finally {
        setIsTyping(false);
      }
    },
    [isTyping, onSendMessage]
  );

  /* ---------------- Launcher bubble ---------------- */
  if (!open) {
    return (
      <button
        onClick={() => setOpen(true)}
        aria-label="Open Winnie Super AI Copilot"
        className="fixed bottom-6 right-6 z-[9999] flex h-16 w-16 items-center justify-center rounded-full bg-gradient-to-br from-amber-400 via-orange-500 to-rose-500 text-white shadow-[0_10px_30px_rgba(249,115,22,0.45)] transition-transform duration-300 hover:scale-110 active:scale-95"
      >
        <span className="absolute inset-0 rounded-full bg-orange-400/40 animate-ping opacity-30" />
        <svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M12 8V4H8" />
          <rect x="4" y="8" width="16" height="12" rx="3" />
          <path d="M2 14h2" />
          <path d="M20 14h2" />
          <path d="M15 13v.01" />
          <path d="M9 13v.01" />
        </svg>
      </button>
    );
  }

  /* ---------------- Panel ---------------- */
  return (
    <div
      className={
        fullscreen
          ? 'fixed inset-0 z-[9999] flex items-stretch justify-center bg-black/40 backdrop-blur-sm'
          : 'fixed bottom-6 right-6 z-[9999]'
      }
    >
      <div
        role="dialog"
        aria-label="Winnie Super AI Copilot"
        className={
          (fullscreen
            ? 'w-full max-w-4xl mx-auto my-auto rounded-none sm:rounded-3xl'
            : 'w-[380px] max-w-[calc(100vw-3rem)] rounded-3xl') +
          ' flex flex-col overflow-hidden border border-white/10 bg-slate-900/90 text-slate-100 shadow-2xl backdrop-blur-xl transition-all duration-300'
        }
        style={fullscreen ? { height: '100%' } : { height: 'min(620px, calc(100vh - 3rem))' }}
      >
        {/* ---------- Header ---------- */}
        <div className="relative flex items-center gap-3 bg-gradient-to-r from-amber-500 via-orange-500 to-rose-500 px-4 py-3 text-white">
          <div className="flex h-9 w-9 items-center justify-center rounded-full bg-white/20 backdrop-blur">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M12 8V4H8" />
              <rect x="4" y="8" width="16" height="12" rx="3" />
              <path d="M15 13v.01" />
              <path d="M9 13v.01" />
            </svg>
          </div>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-semibold tracking-wide">Winnie Super AI Copilot</p>
            <p className="flex items-center gap-1.5 text-[11px] text-white/85">
              <span className="inline-block h-1.5 w-1.5 rounded-full bg-emerald-300 animate-pulse" />
              Online — Admin Workspace
            </p>
          </div>

          {/* Fullscreen toggle */}
          <button
            onClick={() => setFullscreen((f) => !f)}
            aria-label={fullscreen ? 'Exit fullscreen' : 'Enter fullscreen'}
            title={fullscreen ? 'Exit fullscreen (Esc)' : 'Fullscreen'}
            className="rounded-lg p-1.5 text-white/90 transition hover:bg-white/20 hover:text-white"
          >
            {fullscreen ? (
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M8 3v3a2 2 0 0 1-2 2H3" />
                <path d="M21 8h-3a2 2 0 0 1-2-2V3" />
                <path d="M3 16h3a2 2 0 0 1 2 2v3" />
                <path d="M16 21v-3a2 2 0 0 1 2-2h3" />
              </svg>
            ) : (
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M8 3H5a2 2 0 0 0-2 2v3" />
                <path d="M21 8V5a2 2 0 0 0-2-2h-3" />
                <path d="M3 16v3a2 2 0 0 0 2 2h3" />
                <path d="M16 21h3a2 2 0 0 0 2-2v-3" />
              </svg>
            )}
          </button>

          {/* Close */}
          <button
            onClick={() => { setOpen(false); setFullscreen(false); }}
            aria-label="Close copilot"
            className="rounded-lg p-1.5 text-white/90 transition hover:bg-white/20 hover:text-white"
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M18 6 6 18" />
              <path d="M6 6l12 12" />
            </svg>
          </button>
        </div>

        {/* ---------- Messages ---------- */
        <div ref={scrollRef} className="flex-1 space-y-3 overflow-y-auto px-4 py-4">
          {messages.map((m) => (
            <div key={m.id} className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}>
              <div
                className={
                  (m.role === 'user'
                    ? 'bg-gradient-to-br from-amber-500 to-orange-600 text-white rounded-2xl rounded-br-md'
                    : 'bg-white/10 text-slate-100 rounded-2xl rounded-bl-md') +
                  ' max-w-[85%] px-3.5 py-2.5 text-sm leading-relaxed shadow-sm'
                }
              >
                {m.content}
              </div>
            </div>
          ))}

          {isTyping && (
            <div className="flex justify-start">
              <div className="flex items-center gap-1.5 rounded-2xl rounded-bl-md bg-white/10 px-4 py-3">
                {[0, 1, 2].map((i) => (
                  <span
                    key={i}
                    className="inline-block h-2 w-2 rounded-full bg-amber-300"
                    style={{
                      animation: 'winnieBounce 1.2s infinite',
                      animationDelay: `${i * 0.18}s`,
                    }}
                  />
                ))}
              </div>
            </div>
          )}
        </div>

        {/* ---------- Quick actions ---------- */
        <div className="flex gap-2 overflow-x-auto px-4 pb-2 [scrollbar-width:none]">
          {QUICK_ACTIONS.map((qa) => (
            <button
              key={qa}
              onClick={() => send(qa)}
              className="whitespace-nowrap rounded-full border border-amber-400/30 bg-amber-400/10 px-3 py-1.5 text-xs font-medium text-amber-300 transition hover:bg-amber-400/20 hover:text-amber-200"
            >
              {qa}
            </button>
          ))}
        </div>

        {/* ---------- Input ---------- */
        <form
          onSubmit={(e) => { e.preventDefault(); send(input); }}
          className="flex items-center gap-2 border-t border-white/10 bg-slate-900/80 px-3 py-3"
        >
          <input
            ref={inputRef}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ask Winnie anything…"
            className="min-w-0 flex-1 rounded-full border border-white/10 bg-white/5 px-4 py-2.5 text-sm text-slate-100 placeholder-slate-400 outline-none transition focus:border-amber-400/50 focus:bg-white/10"
          />
          <button
            type="submit"
            disabled={!input.trim() || isTyping}
            aria-label="Send message"
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-amber-400 to-orange-600 text-white shadow-md transition hover:brightness-110 disabled:opacity-40"
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="m22 2-7 20-4-9-9-4Z" />
              <path d="M22 2 11 13" />
            </svg>
          </button>
        </form>
      </div>

      <style>{`
        @keyframes winnieBounce {
          0%, 60%, 100% { transform: translateY(0); opacity: 0.5; }
          30% { transform: translateY(-5px); opacity: 1; }
        }
      `}</style>
    </div>
  );
}
