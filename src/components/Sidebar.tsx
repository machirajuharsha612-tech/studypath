import { useState } from 'react';
import {
  Bookmark,
  CalendarClock,
  Compass,
  FolderKanban,
  Menu,
  SlidersHorizontal,
  Timer,
  TrendingUp,
  X,
} from 'lucide-react';
import type { ActiveView } from '../types';

interface SidebarProps {
  activeView: ActiveView;
  qualificationLabel: string;
  savedCount: number;
  projectCount: number;
  pendingReminderCount: number;
  onNavigate: (view: ActiveView) => void;
  onEditProfile: () => void;
}

interface NavItem {
  id: ActiveView;
  label: string;
  icon: typeof Compass;
}

const NAV_ITEMS: NavItem[] = [
  { id: 'discover', label: 'Discover', icon: Compass },
  { id: 'nearest', label: 'Nearest Exams', icon: CalendarClock },
  { id: 'skills', label: 'Skill Roadmap', icon: TrendingUp },
  { id: 'studyroom', label: 'Study Room', icon: Timer },
  { id: 'projects', label: 'Projects', icon: FolderKanban },
  { id: 'saved', label: 'Saved Exams', icon: Bookmark },
];

export function Sidebar({
  activeView,
  qualificationLabel,
  savedCount,
  projectCount,
  pendingReminderCount,
  onNavigate,
  onEditProfile,
}: SidebarProps) {
  const [mobileOpen, setMobileOpen] = useState(false);

  const isNavActive = (id: ActiveView) => {
    if (id === 'discover' && (activeView === 'detail' || activeView === 'materials')) {
      return true;
    }
    return activeView === id;
  };

  const handleSelect = (id: ActiveView) => {
    onNavigate(id);
    setMobileOpen(false);
  };

  const renderLinks = () => (
    <nav aria-label="Primary" className="flex flex-col gap-1">
      {NAV_ITEMS.map(({ id, label, icon: Icon }) => {
        const active = isNavActive(id);
        const count =
          id === 'saved'
            ? savedCount
            : id === 'projects'
              ? projectCount
              : 0;
        return (
          <button
            key={id}
            type="button"
            onClick={() => handleSelect(id)}
            aria-current={active ? 'page' : undefined}
            className={`group flex w-full cursor-pointer items-center justify-between gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-400 ${
              active
                ? 'bg-sky-400/18 text-white shadow-[inset_0_0_0_1px_rgba(125,211,252,0.28)]'
                : 'text-slate-300 hover:bg-white/[0.06] hover:text-white'
            }`}
          >
            <span className="flex items-center gap-3">
              <Icon
                className={`h-4 w-4 shrink-0 ${
                  active ? 'text-sky-300' : 'text-slate-400 group-hover:text-slate-200'
                }`}
                aria-hidden="true"
              />
              <span className="whitespace-nowrap">{label}</span>
            </span>
            {count > 0 && (
              <span className="font-mono text-xs text-slate-400 tabular-nums">
                {count}
              </span>
            )}
          </button>
        );
      })}
    </nav>
  );

  return (
    <>
      {/* Mobile slim header bar */}
      <header className="sticky top-0 z-30 flex items-center justify-between border-b border-white/10 bg-[#0b1324]/88 px-4 py-3 backdrop-blur-xl lg:hidden">
        <button
          type="button"
          onClick={() => handleSelect('discover')}
          className="font-display cursor-pointer text-lg font-bold tracking-tight text-white whitespace-nowrap shrink-0"
        >
          ExamPath
        </button>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onEditProfile}
            className="btn-glass cursor-pointer rounded-lg px-3 py-1.5 text-xs font-medium whitespace-nowrap shrink-0"
          >
            Profile
          </button>
          <button
            type="button"
            onClick={() => setMobileOpen(true)}
            aria-label="Open navigation menu"
            className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-lg border border-white/15 bg-white/[0.06] text-slate-100"
          >
            <Menu className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      </header>

      {/* Mobile slide-over drawer */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-50 flex lg:hidden"
          role="dialog"
          aria-modal="true"
          aria-label="Navigation menu"
        >
          <div
            className="fixed inset-0 bg-slate-950/70 backdrop-blur-sm"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="glass-sidebar relative z-10 flex w-72 max-w-[82vw] flex-col justify-between p-5">
            <div>
              <div className="mb-6 flex items-center justify-between">
                <span className="font-display text-xl font-bold tracking-tight text-white">
                  ExamPath
                </span>
                <button
                  type="button"
                  onClick={() => setMobileOpen(false)}
                  aria-label="Close navigation menu"
                  className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg text-slate-300 hover:bg-white/10 hover:text-white"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
              {renderLinks()}
            </div>

            <div className="border-t border-white/10 pt-4">
              <p className="text-xs text-slate-400">Active profile</p>
              <p className="mt-0.5 truncate text-sm font-medium text-white">
                {qualificationLabel}
              </p>
              {pendingReminderCount > 0 && (
                <p className="mt-1 text-xs text-sky-300 tabular-nums">
                  {pendingReminderCount} open reminder{pendingReminderCount === 1 ? '' : 's'}
                </p>
              )}
              <button
                type="button"
                onClick={() => {
                  setMobileOpen(false);
                  onEditProfile();
                }}
                className="btn-glass mt-3 flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl px-3.5 py-2 text-xs font-medium"
              >
                <SlidersHorizontal className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Edit Profile</span>
              </button>
            </div>
          </aside>
        </div>
      )}

      {/* Desktop persistent frosted glass sidebar */}
      <aside className="glass-sidebar hidden w-64 shrink-0 lg:sticky lg:top-0 lg:flex lg:h-screen lg:flex-col lg:justify-between lg:p-5">
        <div>
          <button
            type="button"
            onClick={() => handleSelect('discover')}
            className="font-display mb-8 block cursor-pointer px-2 text-left text-2xl font-bold tracking-tight text-white transition-opacity hover:opacity-90"
          >
            ExamPath
          </button>

          {renderLinks()}
        </div>

        <div className="glass-panel rounded-2xl p-4">
          <p className="text-xs text-slate-400">Qualification</p>
          <p className="mt-0.5 truncate text-sm font-semibold text-white">
            {qualificationLabel}
          </p>
          {pendingReminderCount > 0 && (
            <p className="mt-1 text-xs text-sky-300 tabular-nums">
              {pendingReminderCount} active reminder{pendingReminderCount === 1 ? '' : 's'}
            </p>
          )}
          <button
            type="button"
            onClick={onEditProfile}
            className="btn-glass mt-3.5 flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl px-3 py-2 text-xs font-medium"
          >
            <SlidersHorizontal className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Edit Profile</span>
          </button>
        </div>
      </aside>
    </>
  );
}
