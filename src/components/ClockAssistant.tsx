import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  Compass,
  MessageCircle,
  Pause,
  Play,
  RotateCcw,
  Send,
  Timer,
  Trash2,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import type { ClockChatContext, ClockMessage } from '../types';
import {
  buildChatPayload,
  clampClockPosition,
  parseClockTimerCommand,
  parseInlineTokens,
  type ClockPoint,
} from '../utils/clockHelpers';
import { formatTimer } from '../utils/workspaceEngine';
import { ClockMascot } from './ClockMascot';

interface ClockAssistantProps {
  context: ClockChatContext;
  onOpenStudyRoom: () => void;
}

const WELCOME_MESSAGE: ClockMessage = {
  id: 'welcome',
  role: 'assistant',
  text:
    "Hi! I'm **The Clock** — your study buddy and built-in timer. Ask me how **ExamPath** works, any subject or coding doubt, exam tips, or tell me to **set a timer**.",
  timestamp: 'Now',
};

const QUICK_PROMPTS = [
  'How does ExamPath work?',
  'Explain Big-O notation simply',
  'Best strategy for GATE CS?',
  'Set a 15 min timer',
];

const TIMER_PRESETS = [5, 15, 25, 45];

function playSoftChime() {
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(587.33, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(880, ctx.currentTime + 0.3);
    gain.gain.setValueAtTime(0.08, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.9);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.95);
  } catch {
    // Ignore blocked audio
  }
}

function getDefaultPosition(): ClockPoint {
  if (typeof window === 'undefined') return { x: 20, y: 620 };
  const isDesktop = window.innerWidth >= 1024;
  if (isDesktop) {
    // Park cleanly in the open vertical left sidebar space above the profile card
    return { x: 22, y: Math.max(380, window.innerHeight - 285) };
  }
  return { x: 16, y: Math.max(80, window.innerHeight - 86) };
}

function renderFormattedLine(line: string, keyPrefix: string) {
  const tokens = parseInlineTokens(line);
  return tokens.map((tok, idx) => {
    const key = `${keyPrefix}-${idx}`;
    if (tok.type === 'bold') {
      return (
        <strong key={key} className="font-semibold text-white">
          {tok.value}
        </strong>
      );
    }
    if (tok.type === 'code') {
      return (
        <code
          key={key}
          className="rounded bg-white/12 px-1.5 py-0.5 font-mono text-[11px] text-sky-200"
        >
          {tok.value}
        </code>
      );
    }
    return <span key={key}>{tok.value}</span>;
  });
}

function FormattedMessageText({ text }: { text: string }) {
  const lines = text.split('\n');
  const blocks: { kind: 'p' | 'li'; content: string }[] = [];
  for (const raw of lines) {
    const trimmed = raw.trim();
    if (!trimmed) continue;
    if (/^[-*•]\s+/.test(trimmed)) {
      blocks.push({ kind: 'li', content: trimmed.replace(/^[-*•]\s+/, '') });
    } else {
      blocks.push({ kind: 'p', content: trimmed });
    }
  }

  return (
    <div className="space-y-1.5 text-[13px] leading-relaxed">
      {blocks.map((block, i) =>
        block.kind === 'li' ? (
          <div key={i} className="flex items-start gap-2 pl-0.5">
            <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-sky-300" aria-hidden="true" />
            <span>{renderFormattedLine(block.content, `li-${i}`)}</span>
          </div>
        ) : (
          <p key={i}>{renderFormattedLine(block.content, `p-${i}`)}</p>
        ),
      )}
    </div>
  );
}

export function ClockAssistant({ context, onOpenStudyRoom }: ClockAssistantProps) {
  const [open, setOpen] = useState(false);
  const [tab, setTab] = useState<'chat' | 'timer'>('chat');

  // Position & dragging state
  const [position, setPosition] = useState<ClockPoint>(getDefaultPosition);
  const [hasMoved, setHasMoved] = useState(false);
  const [dragging, setDragging] = useState(false);
  const dragRef = useRef<{
    startX: number;
    startY: number;
    originX: number;
    originY: number;
    moved: boolean;
  } | null>(null);

  // Built-in quick timer state
  const [totalSeconds, setTotalSeconds] = useState(25 * 60);
  const [remainingSeconds, setRemainingSeconds] = useState(25 * 60);
  const [running, setRunning] = useState(false);
  const [complete, setComplete] = useState(false);
  const [customMinutes, setCustomMinutes] = useState(10);
  const [soundEnabled, setSoundEnabled] = useState(true);

  // Chat state
  const [messages, setMessages] = useState<ClockMessage[]>([WELCOME_MESSAGE]);
  const [inputValue, setInputValue] = useState('');
  const [loading, setLoading] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement | null>(null);

  // Keep docked position responsive on resize if user hasn't manually dragged it
  useEffect(() => {
    const handleResize = () => {
      if (!hasMoved) {
        setPosition(getDefaultPosition());
      } else {
        setPosition((prev) =>
          clampClockPosition(prev.x, prev.y, 72, 72, window.innerWidth, window.innerHeight),
        );
      }
    };
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, [hasMoved]);

  // Countdown tick
  useEffect(() => {
    if (!running) return;
    const id = window.setInterval(() => {
      setRemainingSeconds((prev) => {
        if (prev <= 1) {
          window.clearInterval(id);
          setRunning(false);
          setComplete(true);
          if (soundEnabled) playSoftChime();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [running, soundEnabled]);

  // Scroll chat to newest message
  useEffect(() => {
    if (open && tab === 'chat') {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, loading, open, tab]);

  const progress =
    totalSeconds > 0 ? Math.min(1, Math.max(0, 1 - remainingSeconds / totalSeconds)) : 0;

  const timerStatusLabel = useMemo(() => {
    if (running) return `Running (${formatTimer(remainingSeconds)} left)`;
    if (complete) return 'Timer finished!';
    if (remainingSeconds < totalSeconds) return `Paused at ${formatTimer(remainingSeconds)}`;
    return `Ready (${Math.round(totalSeconds / 60)} min)`;
  }, [running, complete, remainingSeconds, totalSeconds]);

  const startPresetTimer = (minutes: number) => {
    const clamped = Math.min(180, Math.max(1, Math.round(minutes)));
    setTotalSeconds(clamped * 60);
    setRemainingSeconds(clamped * 60);
    setComplete(false);
    setRunning(true);
  };

  const selectPreset = (minutes: number) => {
    const clamped = Math.min(180, Math.max(1, Math.round(minutes)));
    setRunning(false);
    setComplete(false);
    setTotalSeconds(clamped * 60);
    setRemainingSeconds(clamped * 60);
  };

  const toggleTimer = () => {
    if (remainingSeconds === 0) {
      setRemainingSeconds(totalSeconds);
      setComplete(false);
    }
    setRunning((prev) => !prev);
  };

  const resetTimer = () => {
    setRunning(false);
    setComplete(false);
    setRemainingSeconds(totalSeconds);
  };

  const handleDockLeft = () => {
    setHasMoved(false);
    setPosition(getDefaultPosition());
  };

  // Dragging handlers (distinguishes click vs drag)
  const handlePointerDown = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (e.button !== 0) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    dragRef.current = {
      startX: e.clientX,
      startY: e.clientY,
      originX: position.x,
      originY: position.y,
      moved: false,
    };
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLButtonElement>) => {
    const drag = dragRef.current;
    if (!drag) return;
    const dx = e.clientX - drag.startX;
    const dy = e.clientY - drag.startY;
    if (!drag.moved && Math.hypot(dx, dy) > 6) {
      drag.moved = true;
      setDragging(true);
      setHasMoved(true);
    }
    if (drag.moved) {
      setPosition(
        clampClockPosition(
          drag.originX + dx,
          drag.originY + dy,
          72,
          72,
          window.innerWidth,
          window.innerHeight,
        ),
      );
    }
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLButtonElement>) => {
    const drag = dragRef.current;
    if (!drag) return;
    dragRef.current = null;
    try {
      e.currentTarget.releasePointerCapture(e.pointerId);
    } catch {
      // Already released
    }
    setDragging(false);
    if (!drag.moved) {
      setOpen((prev) => !prev);
    }
  };

  const sendMessage = async (rawText: string) => {
    const text = rawText.trim();
    if (!text || loading) return;

    const timerCmdMinutes = parseClockTimerCommand(text);
    const nowLabel = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    const userMsg: ClockMessage = {
      id: `u-${Date.now()}`,
      role: 'user',
      text,
      timestamp: nowLabel,
    };

    const nextHistory = [...messages, userMsg];
    setMessages(nextHistory);
    setInputValue('');
    setLoading(true);

    try {
      const payload = buildChatPayload(messages, text, {
        ...context,
        timerStatus: timerStatusLabel,
      });
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = (await res.json().catch(() => ({}))) as { reply?: string; error?: string };
      if (!res.ok || !data.reply) {
        throw new Error(data.error || 'The Clock could not respond right now.');
      }

      const replyMsg: ClockMessage = {
        id: `a-${Date.now()}`,
        role: 'assistant',
        text: data.reply,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        suggestedTimerMinutes: timerCmdMinutes ?? undefined,
      };
      setMessages((prev) => [...prev, replyMsg]);
    } catch (err) {
      const errText =
        err instanceof Error ? err.message : 'Unable to reach The Clock AI service right now.';
      setMessages((prev) => [
        ...prev,
        {
          id: `e-${Date.now()}`,
          role: 'assistant',
          text: errText,
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          isError: true,
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void sendMessage(inputValue);
  };

  // Compute safe popover position anchored near The Clock icon
  const panelStyle = useMemo(() => {
    if (typeof window === 'undefined') return { left: 20, bottom: 24 };
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const panelW = Math.min(390, vw - 24);
    const panelH = Math.min(540, vh - 32);

    if (vw < 640) {
      return { left: 12, right: 12, bottom: 12, maxHeight: vh - 24 };
    }

    const leftCandidate = position.x < vw / 2 ? position.x : position.x - panelW + 64;
    const left = Math.min(vw - panelW - 16, Math.max(16, leftCandidate));
    const bottomCandidate = vh - position.y - 64;
    const bottom = Math.min(vh - panelH - 16, Math.max(16, bottomCandidate));
    return { left, bottom, width: panelW };
  }, [position, open]);

  // Mini SVG timer geometry for Timer tab
  const timerRadius = 64;
  const timerCircumference = 2 * Math.PI * timerRadius;
  const timerDashOffset = timerCircumference * (1 - progress);

  return (
    <>
      {/* Draggable Floating Moving Icon */}
      {!open && (
        <div
          className="fixed z-40 select-none"
          style={{ left: position.x, top: position.y }}
        >
          <button
            type="button"
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            aria-label={
              running
                ? `Open The Clock assistant (timer ${formatTimer(remainingSeconds)} remaining)`
                : 'Open The Clock AI assistant and timer'
            }
            className="group relative flex cursor-grab items-center gap-2.5 rounded-full focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-sky-400 active:cursor-grabbing"
          >
            {/* Soft horizon glow halo behind the mascot */}
            <span
              aria-hidden="true"
              className="clock-aura pointer-events-none absolute -inset-1.5 rounded-full bg-gradient-to-tr from-sky-400/35 via-teal-300/25 to-indigo-400/35 blur-md"
            />

            <span
              className={`relative flex h-[62px] w-[62px] items-center justify-center rounded-full border border-sky-300/35 bg-[#0c1a30]/88 shadow-[0_14px_30px_-10px_rgba(2,6,23,0.9)] backdrop-blur-xl transition-transform duration-150 group-hover:scale-105 ${
                dragging ? '' : running ? 'clock-float-active' : 'clock-float'
              }`}
            >
              <ClockMascot
                size={52}
                running={running}
                thinking={loading}
                progress={progress}
                complete={complete}
              />
            </span>

            {/* Live label / countdown pill beside mascot (compact orb-only on narrow phones when idle) */}
            <span
              className={`relative rounded-xl border px-3 py-1.5 text-left shadow-lg backdrop-blur-xl transition-opacity duration-200 ${
                running || complete
                  ? 'border-sky-300/40 bg-[#0b182d]/94 opacity-100'
                  : 'hidden border-white/15 bg-[#0b182d]/90 opacity-95 group-hover:opacity-100 sm:block'
              }`}
            >
              <span className="block font-display text-xs font-bold leading-none text-white">
                The Clock
              </span>
              <span
                className={`mt-0.5 block font-mono text-[11px] leading-none tabular-nums ${
                  complete
                    ? 'text-emerald-300'
                    : running
                      ? 'text-sky-300'
                      : 'text-slate-300'
                }`}
              >
                {complete
                  ? 'Time is up!'
                  : running
                    ? formatTimer(remainingSeconds)
                    : 'Ask AI · Timer'}
              </span>
            </span>
          </button>
        </div>
      )}

      {/* Expanded Frosted Glass Chatbot + Timer Panel */}
      {open && (
        <aside
          role="dialog"
          aria-label="The Clock AI Assistant and Timer"
          style={panelStyle}
          className="fixed z-50 flex max-h-[82vh] flex-col overflow-hidden rounded-2xl border border-sky-300/25 bg-[#091324]/95 shadow-[0_24px_60px_-12px_rgba(2,6,23,0.94),inset_0_1px_0_rgba(255,255,255,0.14)] backdrop-blur-2xl sm:h-[540px]"
        >
          {/* Header */}
          <div className="flex items-center justify-between gap-3 border-b border-white/10 bg-gradient-to-r from-sky-500/12 via-indigo-500/8 to-teal-400/10 px-4 py-3">
            <div className="flex min-w-0 items-center gap-2.5">
              <div className="shrink-0">
                <ClockMascot
                  size={40}
                  running={running}
                  thinking={loading}
                  progress={progress}
                  complete={complete}
                />
              </div>
              <div className="min-w-0">
                <h2 className="font-display text-base font-bold leading-tight text-white">
                  The Clock
                </h2>
                <p className="truncate text-[11px] text-sky-200/85">
                  {loading
                    ? 'Thinking...'
                    : running
                      ? `Timer running · ${formatTimer(remainingSeconds)}`
                      : 'AI Study Buddy & Timer'}
                </p>
              </div>
            </div>

            <div className="flex shrink-0 items-center gap-1">
              {hasMoved && (
                <button
                  type="button"
                  onClick={handleDockLeft}
                  title="Dock back to left side"
                  aria-label="Dock The Clock back to left side"
                  className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg text-slate-300 transition-colors hover:bg-white/10 hover:text-sky-200"
                >
                  <Compass className="h-4 w-4" aria-hidden="true" />
                </button>
              )}
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Minimize The Clock"
                className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg text-slate-300 transition-colors hover:bg-white/10 hover:text-white"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          </div>

          {/* Mode Tabs: Chat AI | Timer */}
          <div className="flex items-center justify-between gap-2 border-b border-white/10 px-3 py-2">
            <div
              role="tablist"
              aria-label="The Clock modes"
              className="flex flex-1 items-center gap-1 rounded-xl bg-slate-950/50 p-1"
            >
              <button
                type="button"
                role="tab"
                aria-selected={tab === 'chat'}
                onClick={() => setTab('chat')}
                className={`flex flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-lg py-1.5 text-xs font-medium transition-colors ${
                  tab === 'chat'
                    ? 'bg-sky-400 font-semibold text-slate-950'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                <MessageCircle className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Ask AI</span>
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={tab === 'timer'}
                onClick={() => setTab('timer')}
                className={`flex flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-lg py-1.5 text-xs font-medium transition-colors tabular-nums ${
                  tab === 'timer'
                    ? 'bg-sky-400 font-semibold text-slate-950'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                <Timer className="h-3.5 w-3.5" aria-hidden="true" />
                <span>
                  Timer{running ? ` · ${formatTimer(remainingSeconds)}` : ''}
                </span>
              </button>
            </div>

            {tab === 'chat' && messages.length > 1 && (
              <button
                type="button"
                onClick={() => setMessages([WELCOME_MESSAGE])}
                title="Clear chat"
                aria-label="Clear chat history"
                className="inline-flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-white/10 hover:text-rose-300"
              >
                <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            )}
          </div>

          {/* Tab Body: Ask AI */}
          {tab === 'chat' && (
            <>
              <div className="flex-1 space-y-3 overflow-y-auto px-4 py-4">
                {messages.map((msg) => (
                  <div
                    key={msg.id}
                    className={`flex flex-col ${
                      msg.role === 'user' ? 'items-end' : 'items-start'
                    }`}
                  >
                    <div
                      className={`max-w-[88%] rounded-2xl px-3.5 py-2.5 ${
                        msg.role === 'user'
                          ? 'bg-sky-400 font-medium text-slate-950'
                          : msg.isError
                            ? 'border border-rose-400/40 bg-rose-500/12 text-rose-100'
                            : 'border border-white/12 bg-white/[0.06] text-slate-100'
                      }`}
                    >
                      {msg.role === 'user' ? (
                        <p className="text-[13px] leading-relaxed">{msg.text}</p>
                      ) : (
                        <FormattedMessageText text={msg.text} />
                      )}

                      {msg.suggestedTimerMinutes && (
                        <button
                          type="button"
                          onClick={() => {
                            startPresetTimer(msg.suggestedTimerMinutes!);
                            setTab('timer');
                          }}
                          className="btn-horizon mt-2.5 inline-flex cursor-pointer items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs"
                        >
                          <Timer className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Start {msg.suggestedTimerMinutes} min timer</span>
                        </button>
                      )}
                    </div>
                    <span className="mt-1 px-1 font-mono text-[10px] text-slate-500">
                      {msg.timestamp}
                    </span>
                  </div>
                ))}

                {messages.length === 1 && !loading && (
                  <div className="pt-1">
                    <p className="mb-2 text-[11px] font-medium text-slate-400">
                      Try asking:
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      {QUICK_PROMPTS.map((prompt) => (
                        <button
                          key={prompt}
                          type="button"
                          onClick={() => void sendMessage(prompt)}
                          className="btn-glass cursor-pointer rounded-lg px-2.5 py-1.5 text-xs text-sky-100"
                        >
                          {prompt}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {loading && (
                  <div className="flex items-start">
                    <div
                      aria-label="The Clock is thinking"
                      className="inline-flex items-center gap-1.5 rounded-2xl border border-white/12 bg-white/[0.06] px-4 py-3"
                    >
                      <span className="clock-typing-dot h-2 w-2 rounded-full bg-sky-300" />
                      <span
                        className="clock-typing-dot h-2 w-2 rounded-full bg-teal-300"
                        style={{ animationDelay: '0.18s' }}
                      />
                      <span
                        className="clock-typing-dot h-2 w-2 rounded-full bg-indigo-300"
                        style={{ animationDelay: '0.36s' }}
                      />
                    </div>
                  </div>
                )}
                <div ref={messagesEndRef} />
              </div>

              <form
                onSubmit={handleSubmit}
                className="flex items-center gap-2 border-t border-white/10 bg-slate-950/40 p-3"
              >
                <label htmlFor="clock-chat-input" className="sr-only">
                  Ask The Clock anything
                </label>
                <input
                  id="clock-chat-input"
                  type="text"
                  value={inputValue}
                  onChange={(e) => setInputValue(e.target.value)}
                  placeholder="Ask about the site, subjects, or exams..."
                  disabled={loading}
                  className="glass-input flex-1 rounded-xl px-3.5 py-2.5 text-xs placeholder:text-slate-400 disabled:opacity-60"
                />
                <button
                  type="submit"
                  disabled={loading || !inputValue.trim()}
                  aria-label="Send message"
                  className="btn-horizon inline-flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-xl disabled:cursor-not-allowed disabled:opacity-45"
                >
                  <Send className="h-4 w-4" aria-hidden="true" />
                </button>
              </form>
            </>
          )}

          {/* Tab Body: Built-in Quick Timer */}
          {tab === 'timer' && (
            <div className="flex flex-1 flex-col items-center justify-between overflow-y-auto px-5 py-6 text-center">
              <div className="relative flex h-44 w-44 items-center justify-center">
                <svg
                  className="absolute inset-0 -rotate-90"
                  width="176"
                  height="176"
                  viewBox="0 0 176 176"
                  aria-hidden="true"
                >
                  <circle
                    cx="88"
                    cy="88"
                    r={timerRadius}
                    fill="rgba(15, 23, 42, 0.5)"
                    stroke="rgba(255, 255, 255, 0.12)"
                    strokeWidth="6"
                  />
                  <circle
                    cx="88"
                    cy="88"
                    r={timerRadius}
                    fill="none"
                    stroke={complete ? '#34d399' : '#38bdf8'}
                    strokeWidth="6"
                    strokeLinecap="round"
                    strokeDasharray={timerCircumference}
                    strokeDashoffset={timerDashOffset}
                    style={{ transition: 'stroke-dashoffset 0.35s ease' }}
                  />
                </svg>

                <div className="relative z-10">
                  <p
                    aria-live="polite"
                    className="font-mono text-3xl font-semibold tracking-tight text-white tabular-nums"
                  >
                    {formatTimer(remainingSeconds)}
                  </p>
                  <p className="mt-1 text-[11px] text-sky-200/85">
                    {complete ? 'Done!' : running ? 'Running' : 'Ready'}
                  </p>
                </div>
              </div>

              <div className="mt-4 flex items-center gap-2">
                <button
                  type="button"
                  onClick={toggleTimer}
                  className="btn-horizon inline-flex h-10 cursor-pointer items-center gap-1.5 rounded-xl px-5 text-xs whitespace-nowrap"
                >
                  {running ? (
                    <>
                      <Pause className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Pause</span>
                    </>
                  ) : (
                    <>
                      <Play className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>{remainingSeconds === 0 ? 'Restart' : 'Start'}</span>
                    </>
                  )}
                </button>
                <button
                  type="button"
                  onClick={resetTimer}
                  aria-label="Reset Clock timer"
                  className="btn-glass inline-flex h-10 cursor-pointer items-center gap-1.5 rounded-xl px-3.5 text-xs"
                >
                  <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Reset</span>
                </button>
                <button
                  type="button"
                  onClick={() => setSoundEnabled((s) => !s)}
                  aria-label={soundEnabled ? 'Mute chime' : 'Unmute chime'}
                  aria-pressed={soundEnabled}
                  className="btn-glass inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-xl"
                >
                  {soundEnabled ? (
                    <Volume2 className="h-3.5 w-3.5 text-sky-300" aria-hidden="true" />
                  ) : (
                    <VolumeX className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
                  )}
                </button>
              </div>

              <div className="mt-5 w-full space-y-3 border-t border-white/10 pt-4">
                <div className="grid grid-cols-4 gap-1.5">
                  {TIMER_PRESETS.map((mins) => {
                    const active = Math.round(totalSeconds / 60) === mins;
                    return (
                      <button
                        key={mins}
                        type="button"
                        onClick={() => selectPreset(mins)}
                        className={`cursor-pointer rounded-lg border py-1.5 font-mono text-xs transition-colors ${
                          active
                            ? 'border-sky-300/60 bg-sky-400/20 font-semibold text-sky-100'
                            : 'border-white/12 bg-white/[0.04] text-slate-300 hover:bg-white/10 hover:text-white'
                        }`}
                      >
                        {mins}m
                      </button>
                    );
                  })}
                </div>

                <div className="flex items-center justify-center gap-2">
                  <label htmlFor="clock-custom-min" className="text-xs text-slate-400">
                    Custom:
                  </label>
                  <input
                    id="clock-custom-min"
                    type="number"
                    min={1}
                    max={180}
                    value={customMinutes}
                    onChange={(e) => setCustomMinutes(Number(e.target.value))}
                    className="glass-input w-16 rounded-lg px-2 py-1 text-center font-mono text-xs tabular-nums"
                  />
                  <button
                    type="button"
                    onClick={() => startPresetTimer(customMinutes)}
                    className="btn-glass cursor-pointer rounded-lg px-3 py-1 text-xs font-medium text-sky-200"
                  >
                    Start min
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    setOpen(false);
                    onOpenStudyRoom();
                  }}
                  className="btn-glass flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-xl py-2 text-xs font-medium text-sky-200"
                >
                  <span>Open Full Study Room</span>
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </div>
            </div>
          )}
        </aside>
      )}
    </>
  );
}
