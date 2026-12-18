import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  Maximize2,
  Minimize2,
  Pause,
  Play,
  Plus,
  RotateCcw,
  Target,
  Trash2,
  Volume2,
  VolumeX,
} from 'lucide-react';
import type { StudyTask, WallpaperPreset } from '../types';
import { formatTimer } from '../utils/workspaceEngine';
import { LiveWallpaperCanvas } from './LiveWallpaperCanvas';

interface StudyRoomViewProps {
  tasks: StudyTask[];
  activeTaskId: string | null;
  completedSessions: number;
  focusedMinutes: number;
  onAddTask: (title: string, tag: string) => void;
  onToggleTask: (id: string) => void;
  onDeleteTask: (id: string) => void;
  onSetActiveTask: (id: string | null) => void;
  onSessionComplete: (minutes: number) => void;
}

type TimerMode = 'focus' | 'deep' | 'short' | 'long' | 'custom';

const MODES: { id: Exclude<TimerMode, 'custom'>; label: string; minutes: number }[] = [
  { id: 'focus', label: 'Focus', minutes: 25 },
  { id: 'deep', label: 'Deep Work', minutes: 50 },
  { id: 'short', label: 'Short Break', minutes: 5 },
  { id: 'long', label: 'Long Break', minutes: 15 },
];

const WALLPAPERS: { id: WallpaperPreset; label: string }[] = [
  { id: 'horizon', label: 'Dawn Horizon' },
  { id: 'rain', label: 'Rainy Glass' },
  { id: 'ocean', label: 'Ocean Drift' },
  { id: 'starlight', label: 'Starlight Calm' },
];

function playSoftChime() {
  try {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(528, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(660, ctx.currentTime + 0.35);
    gain.gain.setValueAtTime(0.08, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 1.1);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 1.15);
  } catch {
    // Audio playback blocked or unavailable
  }
}

export function StudyRoomView({
  tasks,
  activeTaskId,
  completedSessions,
  focusedMinutes,
  onAddTask,
  onToggleTask,
  onDeleteTask,
  onSetActiveTask,
  onSessionComplete,
}: StudyRoomViewProps) {
  const [mode, setMode] = useState<TimerMode>('focus');
  const [customMinutes, setCustomMinutes] = useState(35);
  const [totalSeconds, setTotalSeconds] = useState(25 * 60);
  const [remainingSeconds, setRemainingSeconds] = useState(25 * 60);
  const [running, setRunning] = useState(false);
  const [wallpaper, setWallpaper] = useState<WallpaperPreset>('horizon');
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [zenMode, setZenMode] = useState(false);

  const [newTaskTitle, setNewTaskTitle] = useState('');
  const [newTaskTag, setNewTaskTag] = useState('');
  const [taskFilter, setTaskFilter] = useState<'all' | 'active' | 'done'>('all');

  const completedRef = useRef(false);

  useEffect(() => {
    if (!running) return;
    const timer = window.setInterval(() => {
      setRemainingSeconds((prev) => {
        if (prev <= 1) {
          window.clearInterval(timer);
          setRunning(false);
          if (!completedRef.current) {
            completedRef.current = true;
            if (soundEnabled) playSoftChime();
            if (mode === 'focus' || mode === 'deep' || mode === 'custom') {
              onSessionComplete(Math.max(1, Math.round(totalSeconds / 60)));
            }
          }
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [running, soundEnabled, mode, totalSeconds, onSessionComplete]);

  const selectMode = (nextMode: Exclude<TimerMode, 'custom'>) => {
    const cfg = MODES.find((m) => m.id === nextMode)!;
    setRunning(false);
    completedRef.current = false;
    setMode(nextMode);
    setTotalSeconds(cfg.minutes * 60);
    setRemainingSeconds(cfg.minutes * 60);
  };

  const applyCustomMinutes = () => {
    const clamped = Math.min(180, Math.max(1, Math.floor(customMinutes || 25)));
    setCustomMinutes(clamped);
    setRunning(false);
    completedRef.current = false;
    setMode('custom');
    setTotalSeconds(clamped * 60);
    setRemainingSeconds(clamped * 60);
  };

  const handleToggleRun = () => {
    if (remainingSeconds === 0) {
      completedRef.current = false;
      setRemainingSeconds(totalSeconds);
    }
    setRunning((prev) => !prev);
  };

  const handleReset = () => {
    setRunning(false);
    completedRef.current = false;
    setRemainingSeconds(totalSeconds);
  };

  const handleAddTaskSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const title = newTaskTitle.trim();
    if (!title) return;
    onAddTask(title, newTaskTag.trim() || 'Study');
    setNewTaskTitle('');
    setNewTaskTag('');
  };

  const filteredTasks = useMemo(() => {
    if (taskFilter === 'active') return tasks.filter((t) => !t.done);
    if (taskFilter === 'done') return tasks.filter((t) => t.done);
    return tasks;
  }, [tasks, taskFilter]);

  const activeTask = tasks.find((t) => t.id === activeTaskId && !t.done) ?? null;
  const progress =
    totalSeconds > 0 ? Math.min(1, Math.max(0, 1 - remainingSeconds / totalSeconds)) : 0;

  // Ring geometry
  const radius = 108;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference * (1 - progress);

  return (
    <div
      className={
        zenMode
          ? 'fixed inset-0 z-50 flex flex-col bg-[#07101f]'
          : 'mx-auto max-w-6xl px-4 py-6 sm:px-6 sm:py-8'
      }
    >
      {!zenMode && (
        <div className="mb-6 flex flex-col justify-between gap-3 border-b border-white/10 pb-5 sm:flex-row sm:items-end">
          <div>
            <h1 className="font-display text-3xl font-bold tracking-tight text-white">
              Online Study Room
            </h1>
            <p className="mt-1 text-sm text-slate-300">
              Quiet focus timer over live moving scenery with an integrated session task list.
            </p>
          </div>
          <div className="flex items-center gap-4 text-xs text-slate-300 tabular-nums">
            <span>
              <strong className="font-mono text-sky-300">{completedSessions}</strong> sessions completed
            </span>
            <span aria-hidden="true">·</span>
            <span>
              <strong className="font-mono text-emerald-300">{focusedMinutes}m</strong> focused today
            </span>
          </div>
        </div>
      )}

      <div
        className={
          zenMode
            ? 'relative flex flex-1 flex-col'
            : 'grid grid-cols-1 gap-6 lg:grid-cols-12'
        }
      >
        {/* Live Wallpaper + Timer Stage */}
        <section
          aria-label="Focus timer and live wallpaper"
          className={`relative overflow-hidden border border-white/15 bg-[#091325] ${
            zenMode
              ? 'flex flex-1 flex-col justify-between'
              : 'flex min-h-[460px] flex-col justify-between rounded-2xl lg:col-span-7'
          }`}
        >
          <div className="absolute inset-0">
            <LiveWallpaperCanvas preset={wallpaper} />
            <div className="absolute inset-0 bg-gradient-to-t from-slate-950/60 via-slate-950/20 to-slate-950/35" />
          </div>

          {/* Top bar over wallpaper: scene switcher + utility buttons */}
          <div className="relative z-10 flex flex-wrap items-center justify-between gap-3 p-4 sm:p-5">
            <div
              role="group"
              aria-label="Live wallpaper scenes"
              className="flex flex-wrap items-center gap-1 rounded-xl border border-white/15 bg-slate-950/45 p-1 backdrop-blur-md"
            >
              {WALLPAPERS.map((wp) => {
                const active = wallpaper === wp.id;
                return (
                  <button
                    key={wp.id}
                    type="button"
                    onClick={() => setWallpaper(wp.id)}
                    aria-pressed={active}
                    className={`cursor-pointer rounded-lg px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                      active
                        ? 'bg-white/20 text-white'
                        : 'text-slate-300 hover:text-white'
                    }`}
                  >
                    {wp.label}
                  </button>
                );
              })}
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setSoundEnabled((s) => !s)}
                aria-label={soundEnabled ? 'Mute completion chime' : 'Unmute completion chime'}
                aria-pressed={soundEnabled}
                className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-lg border border-white/15 bg-slate-950/45 text-slate-200 backdrop-blur-md transition-colors hover:bg-white/15"
              >
                {soundEnabled ? (
                  <Volume2 className="h-4 w-4" aria-hidden="true" />
                ) : (
                  <VolumeX className="h-4 w-4 text-slate-400" aria-hidden="true" />
                )}
              </button>
              <button
                type="button"
                onClick={() => setZenMode((z) => !z)}
                aria-label={zenMode ? 'Exit fullscreen study room' : 'Expand fullscreen study room'}
                className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-lg border border-white/15 bg-slate-950/45 text-slate-200 backdrop-blur-md transition-colors hover:bg-white/15"
              >
                {zenMode ? (
                  <Minimize2 className="h-4 w-4" aria-hidden="true" />
                ) : (
                  <Maximize2 className="h-4 w-4" aria-hidden="true" />
                )}
              </button>
            </div>
          </div>

          {/* Center timer ring */}
          <div className="relative z-10 flex flex-col items-center justify-center px-6 py-4 text-center">
            <div className="relative flex h-64 w-64 items-center justify-center">
              <svg
                className="absolute inset-0 -rotate-90"
                width="256"
                height="256"
                viewBox="0 0 256 256"
                aria-hidden="true"
              >
                <circle
                  cx="128"
                  cy="128"
                  r={radius}
                  fill="rgba(15, 23, 42, 0.34)"
                  stroke="rgba(255, 255, 255, 0.16)"
                  strokeWidth="6"
                />
                <circle
                  cx="128"
                  cy="128"
                  r={radius}
                  fill="none"
                  stroke="#7dd3fc"
                  strokeWidth="6"
                  strokeLinecap="round"
                  strokeDasharray={circumference}
                  strokeDashoffset={dashOffset}
                  style={{ transition: 'stroke-dashoffset 0.35s ease' }}
                />
              </svg>

              <div className="relative z-10">
                <p className="text-xs font-medium text-sky-200">
                  {mode === 'custom'
                    ? 'Custom Focus'
                    : MODES.find((m) => m.id === mode)?.label}
                </p>
                <p
                  aria-live="polite"
                  className="mt-1 font-mono text-5xl font-medium tracking-tight text-white tabular-nums sm:text-6xl"
                >
                  {formatTimer(remainingSeconds)}
                </p>
                <p className="mt-2 text-xs text-slate-300">
                  {running
                    ? 'In progress'
                    : remainingSeconds === 0
                      ? 'Session complete'
                      : 'Paused'}
                </p>
              </div>
            </div>

            {activeTask && (
              <p className="mt-3 max-w-md rounded-full border border-white/15 bg-slate-950/45 px-4 py-1.5 text-xs text-slate-100 backdrop-blur-md">
                Focusing on: <span className="font-semibold text-sky-200">{activeTask.title}</span>
              </p>
            )}

            {/* Primary controls */}
            <div className="mt-5 flex items-center gap-3">
              <button
                type="button"
                onClick={handleToggleRun}
                className="btn-horizon inline-flex h-11 cursor-pointer items-center gap-2 rounded-xl px-6 text-sm whitespace-nowrap"
              >
                {running ? (
                  <>
                    <Pause className="h-4 w-4" aria-hidden="true" />
                    <span>Pause</span>
                  </>
                ) : (
                  <>
                    <Play className="h-4 w-4" aria-hidden="true" />
                    <span>{remainingSeconds === 0 ? 'Restart' : 'Start Focus'}</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={handleReset}
                aria-label="Reset timer"
                className="inline-flex h-11 cursor-pointer items-center gap-1.5 rounded-xl border border-white/20 bg-slate-950/45 px-4 text-xs font-medium text-slate-100 backdrop-blur-md transition-colors hover:bg-white/15"
              >
                <RotateCcw className="h-4 w-4" aria-hidden="true" />
                <span>Reset</span>
              </button>
            </div>
          </div>

          {/* Bottom mode selector over wallpaper */}
          <div className="relative z-10 flex flex-wrap items-center justify-center gap-2 p-4 sm:p-5">
            {MODES.map((m) => {
              const active = mode === m.id;
              return (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => selectMode(m.id)}
                  aria-pressed={active}
                  className={`cursor-pointer rounded-lg border px-3 py-1.5 text-xs font-medium backdrop-blur-md transition-colors whitespace-nowrap ${
                    active
                      ? 'border-sky-300/60 bg-sky-400/25 text-white'
                      : 'border-white/15 bg-slate-950/40 text-slate-300 hover:bg-white/15 hover:text-white'
                  }`}
                >
                  {m.label} · {m.minutes}m
                </button>
              );
            })}

            <div className="flex items-center gap-1.5 rounded-lg border border-white/15 bg-slate-950/40 px-2 py-1 backdrop-blur-md">
              <label htmlFor="custom-minutes" className="sr-only">
                Custom minutes
              </label>
              <input
                id="custom-minutes"
                type="number"
                min={1}
                max={180}
                value={customMinutes}
                onChange={(e) => setCustomMinutes(Number(e.target.value))}
                className="w-12 bg-transparent text-center font-mono text-xs text-white focus:outline-none tabular-nums"
              />
              <button
                type="button"
                onClick={applyCustomMinutes}
                className="cursor-pointer rounded bg-white/15 px-2 py-0.5 text-[11px] font-medium text-sky-200 hover:bg-white/25"
              >
                Set min
              </button>
            </div>
          </div>
        </section>

        {/* Study Tasks Panel */}
        {!zenMode && (
          <section
            aria-label="Study session tasks"
            className="glass-panel flex flex-col rounded-2xl p-5 sm:p-6 lg:col-span-5"
          >
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-lg font-semibold text-white">Study Tasks</h2>
              <div
                role="tablist"
                aria-label="Filter study tasks"
                className="flex items-center gap-1 rounded-lg bg-white/[0.06] p-0.5 text-[11px]"
              >
                {(['all', 'active', 'done'] as const).map((f) => (
                  <button
                    key={f}
                    type="button"
                    role="tab"
                    aria-selected={taskFilter === f}
                    onClick={() => setTaskFilter(f)}
                    className={`cursor-pointer rounded-md px-2.5 py-1 font-medium capitalize transition-colors ${
                      taskFilter === f
                        ? 'bg-white/18 text-white'
                        : 'text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    {f}
                  </button>
                ))}
              </div>
            </div>

            <form onSubmit={handleAddTaskSubmit} className="mt-4 space-y-2.5">
              <label htmlFor="study-task-title" className="sr-only">
                Add a study task
              </label>
              <input
                id="study-task-title"
                type="text"
                value={newTaskTitle}
                onChange={(e) => setNewTaskTitle(e.target.value)}
                placeholder="What will you study in this session?"
                className="glass-input w-full rounded-xl px-3.5 py-2.5 text-sm placeholder:text-slate-400"
              />
              <div className="flex gap-2">
                <label htmlFor="study-task-tag" className="sr-only">
                  Subject or exam tag
                </label>
                <input
                  id="study-task-tag"
                  type="text"
                  value={newTaskTag}
                  onChange={(e) => setNewTaskTag(e.target.value)}
                  placeholder="Subject / exam tag (optional)"
                  className="glass-input flex-1 rounded-xl px-3 py-2 text-xs placeholder:text-slate-400"
                />
                <button
                  type="submit"
                  className="btn-horizon inline-flex cursor-pointer items-center gap-1.5 rounded-xl px-4 py-2 text-xs whitespace-nowrap shrink-0"
                >
                  <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Add Task</span>
                </button>
              </div>
            </form>

            <div className="mt-5 flex-1">
              {filteredTasks.length === 0 ? (
                <div className="rounded-xl border border-dashed border-white/15 p-6 text-center text-xs text-slate-400">
                  No tasks in this view yet. Add a task above and pin it to your focus timer.
                </div>
              ) : (
                <ul className="divide-y divide-white/8">
                  {filteredTasks.map((task) => {
                    const isActiveFocus = activeTaskId === task.id && !task.done;
                    return (
                      <li
                        key={task.id}
                        className="flex items-start justify-between gap-3 py-3"
                      >
                        <div className="flex min-w-0 items-start gap-2.5">
                          <button
                            type="button"
                            onClick={() => onToggleTask(task.id)}
                            aria-label={`Mark task ${task.title} as ${task.done ? 'active' : 'completed'}`}
                            aria-pressed={task.done}
                            className={`mt-0.5 inline-flex h-5 w-5 shrink-0 cursor-pointer items-center justify-center rounded border transition-colors ${
                              task.done
                                ? 'border-emerald-400 bg-emerald-400 text-slate-950'
                                : 'border-white/25 bg-white/[0.04] text-transparent hover:border-sky-300'
                            }`}
                          >
                            <Check className="h-3 w-3" aria-hidden="true" />
                          </button>
                          <div className="min-w-0">
                            <p
                              className={`text-sm font-medium ${
                                task.done ? 'text-slate-500 line-through' : 'text-slate-100'
                              }`}
                            >
                              {task.title}
                            </p>
                            <p className="mt-0.5 text-xs text-slate-400">
                              {task.tag}
                              {isActiveFocus && (
                                <span className="text-sky-300"> · Active focus</span>
                              )}
                            </p>
                          </div>
                        </div>

                        <div className="flex shrink-0 items-center gap-1">
                          {!task.done && (
                            <button
                              type="button"
                              onClick={() =>
                                onSetActiveTask(isActiveFocus ? null : task.id)
                              }
                              aria-label={
                                isActiveFocus
                                  ? `Unpin ${task.title}`
                                  : `Focus on ${task.title}`
                              }
                              className={`inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg transition-colors ${
                                isActiveFocus
                                  ? 'bg-sky-400/20 text-sky-300'
                                  : 'text-slate-400 hover:bg-white/10 hover:text-white'
                              }`}
                            >
                              <Target className="h-3.5 w-3.5" aria-hidden="true" />
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => onDeleteTask(task.id)}
                            aria-label={`Delete task ${task.title}`}
                            className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-white/10 hover:text-rose-300"
                          >
                            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                          </button>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
          </section>
        )}
      </div>
    </div>
  );
}
