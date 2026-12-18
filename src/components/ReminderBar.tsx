import { useState } from 'react';
import { Bell, Check, ChevronDown, ChevronUp, Plus, Trash2 } from 'lucide-react';
import type { ReminderItem } from '../types';
import { sortReminders } from '../utils/workspaceEngine';

interface ReminderBarProps {
  reminders: ReminderItem[];
  onAdd: (text: string, dueLabel: string) => void;
  onToggle: (id: string) => void;
  onDelete: (id: string) => void;
}

export function ReminderBar({
  reminders,
  onAdd,
  onToggle,
  onDelete,
}: ReminderBarProps) {
  const [expanded, setExpanded] = useState(false);
  const [text, setText] = useState('');
  const [dueLabel, setDueLabel] = useState('');

  const sorted = sortReminders(reminders);
  const activeReminders = sorted.filter((r) => !r.done);
  const nextUp = activeReminders[0];

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = text.trim();
    if (!cleaned) return;
    onAdd(cleaned, dueLabel.trim());
    setText('');
    setDueLabel('');
  };

  return (
    <section
      aria-label="Reminder taskbar"
      className="mx-auto w-full max-w-6xl px-4 pt-4 sm:px-6 lg:pt-5"
    >
      <div className="glass-panel rounded-2xl px-4 py-2.5">
        {/* Compact single-row taskbar on sm+, neatly wrapped 2-line preview on narrow phones */}
        <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2">
          <div className="flex min-w-0 flex-1 items-center gap-2.5">
            <Bell className="h-4 w-4 shrink-0 text-sky-300" aria-hidden="true" />
            <span className="text-xs font-semibold text-slate-200 whitespace-nowrap shrink-0">
              Reminders
              {activeReminders.length > 0 && (
                <span className="ml-1.5 font-mono text-sky-300 tabular-nums">
                  ({activeReminders.length})
                </span>
              )}
            </span>
            <span className="hidden text-slate-500 sm:inline" aria-hidden="true">·</span>

            {nextUp ? (
              <div className="hidden min-w-0 items-center gap-2 sm:flex">
                <button
                  type="button"
                  onClick={() => onToggle(nextUp.id)}
                  aria-label={`Complete reminder ${nextUp.text}`}
                  className="inline-flex h-5 w-5 shrink-0 cursor-pointer items-center justify-center rounded border border-sky-300/45 bg-sky-400/10 text-transparent transition-colors hover:border-sky-300 hover:text-sky-200"
                >
                  <Check className="h-3 w-3" aria-hidden="true" />
                </button>
                <span className="truncate text-xs text-slate-100">
                  {nextUp.text}
                </span>
                {nextUp.dueLabel && (
                  <span className="font-mono text-[11px] text-sky-300/90 whitespace-nowrap shrink-0">
                    {nextUp.dueLabel}
                  </span>
                )}
              </div>
            ) : (
              <span className="hidden truncate text-xs text-slate-400 sm:inline">
                No upcoming reminders — add one to stay on track.
              </span>
            )}
          </div>

          <button
            type="button"
            onClick={() => setExpanded((prev) => !prev)}
            aria-expanded={expanded}
            className="btn-glass inline-flex cursor-pointer items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium whitespace-nowrap shrink-0"
          >
            <span>{expanded ? 'Hide' : 'Manage'}</span>
            {expanded ? (
              <ChevronUp className="h-3.5 w-3.5" aria-hidden="true" />
            ) : (
              <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
            )}
          </button>

          {/* Readable mobile preview line */}
          {!expanded && nextUp && (
            <div className="flex w-full min-w-0 items-center gap-2 border-t border-white/8 pt-2 sm:hidden">
              <button
                type="button"
                onClick={() => onToggle(nextUp.id)}
                aria-label={`Complete reminder ${nextUp.text} (mobile)`}
                className="inline-flex h-4 w-4 shrink-0 cursor-pointer items-center justify-center rounded border border-sky-300/45 bg-sky-400/10 text-transparent"
              >
                <Check className="h-2.5 w-2.5" aria-hidden="true" />
              </button>
              <span className="min-w-0 flex-1 truncate text-xs text-slate-100">
                {nextUp.text}
              </span>
              {nextUp.dueLabel && (
                <span className="font-mono text-[11px] text-sky-300/90 whitespace-nowrap shrink-0">
                  {nextUp.dueLabel}
                </span>
              )}
            </div>
          )}
        </div>

        {/* Expanded quick-add & list */}
        {expanded && (
          <div className="mt-3 border-t border-white/10 pt-3">
            <form onSubmit={handleSubmit} className="flex flex-col gap-2 sm:flex-row">
              <label htmlFor="reminder-text" className="sr-only">
                Reminder text
              </label>
              <input
                id="reminder-text"
                type="text"
                value={text}
                onChange={(e) => setText(e.target.value)}
                placeholder="Add a reminder (e.g., Download GATE admit card, revise OS notes)..."
                className="glass-input flex-1 rounded-lg px-3 py-2 text-xs placeholder:text-slate-400"
              />
              <label htmlFor="reminder-due" className="sr-only">
                Time or date note
              </label>
              <input
                id="reminder-due"
                type="text"
                value={dueLabel}
                onChange={(e) => setDueLabel(e.target.value)}
                placeholder="When? (e.g., Today 6 PM)"
                className="glass-input rounded-lg px-3 py-2 text-xs placeholder:text-slate-400 sm:w-40"
              />
              <button
                type="submit"
                className="btn-horizon inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-lg px-3.5 py-2 text-xs whitespace-nowrap shrink-0"
              >
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Add</span>
              </button>
            </form>

            {sorted.length > 0 && (
              <ul className="mt-3 max-h-44 divide-y divide-white/8 overflow-y-auto">
                {sorted.map((item) => (
                  <li
                    key={item.id}
                    className="flex items-center justify-between gap-3 py-2 text-xs"
                  >
                    <div className="flex min-w-0 items-center gap-2.5">
                      <button
                        type="button"
                        onClick={() => onToggle(item.id)}
                        aria-label={`Mark ${item.text} as ${item.done ? 'active' : 'done'}`}
                        aria-pressed={item.done}
                        className={`inline-flex h-5 w-5 shrink-0 cursor-pointer items-center justify-center rounded border transition-colors ${
                          item.done
                            ? 'border-emerald-400 bg-emerald-400 text-slate-950'
                            : 'border-white/25 bg-white/[0.04] text-transparent hover:border-sky-300'
                        }`}
                      >
                        <Check className="h-3 w-3" aria-hidden="true" />
                      </button>
                      <span
                        className={`truncate ${
                          item.done ? 'text-slate-500 line-through' : 'text-slate-100'
                        }`}
                      >
                        {item.text}
                      </span>
                      {item.dueLabel && (
                        <span className="font-mono text-[11px] text-sky-300/85 whitespace-nowrap shrink-0">
                          {item.dueLabel}
                        </span>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() => onDelete(item.id)}
                      aria-label={`Delete reminder ${item.text}`}
                      className="cursor-pointer rounded p-1 text-slate-400 transition-colors hover:bg-white/10 hover:text-rose-300"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}
      </div>
    </section>
  );
}
