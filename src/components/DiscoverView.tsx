import { ChevronDown, Search, X } from 'lucide-react';
import { EXAM_CITIES, POPULAR_SEARCH_SUGGESTIONS } from '../data/skills';
import type { ExamCategory, ExamMatchResult } from '../types';
import type { SortOption } from '../utils/examEngine';
import { ExamListCard } from './ExamListCard';

interface DiscoverViewProps {
  qualificationLabel: string;
  userSkillCount: number;
  interestQuery: string;
  searchQuery: string;
  category: ExamCategory | 'All';
  city: string;
  eligibleOnly: boolean;
  sortBy: SortOption;
  results: ExamMatchResult[];
  eligibleCount: number;
  openCount: number;
  nextExamDays: number | null;
  savedIds: string[];
  onSearchChange: (q: string) => void;
  onCategoryChange: (c: ExamCategory | 'All') => void;
  onCityChange: (c: string) => void;
  onEligibleOnlyChange: (v: boolean) => void;
  onSortChange: (s: SortOption) => void;
  onToggleSave: (examId: string) => void;
  onOpenDetail: (examId: string) => void;
  onClearInterest: () => void;
  onResetFilters: () => void;
}

const CATEGORIES: (ExamCategory | 'All')[] = [
  'All',
  'College Entrance',
  'M.Tech & PG',
  'Government',
  'PSU & Tech Jobs',
];

export function DiscoverView({
  qualificationLabel,
  userSkillCount,
  interestQuery,
  searchQuery,
  category,
  city,
  eligibleOnly,
  sortBy,
  results,
  eligibleCount,
  openCount,
  nextExamDays,
  savedIds,
  onSearchChange,
  onCategoryChange,
  onCityChange,
  onEligibleOnlyChange,
  onSortChange,
  onToggleSave,
  onOpenDetail,
  onClearInterest,
  onResetFilters,
}: DiscoverViewProps) {
  return (
    <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6 sm:py-8">
      {/* Page intro */}
      <section className="flex flex-col justify-between gap-4 border-b border-white/10 pb-6 sm:flex-row sm:items-end">
        <div className="min-w-0 flex-1">
          <p className="text-xs font-medium text-sky-300">
            Tailored for {qualificationLabel}
            {userSkillCount > 0 ? ` · ${userSkillCount} skill${userSkillCount === 1 ? '' : 's'} added` : ''}
          </p>
          <h1 className="font-display mt-1.5 text-3xl font-bold tracking-tight text-white sm:text-4xl">
            {interestQuery
              ? `Exams for “${interestQuery}”`
              : 'Exams matched to your profile'}
          </h1>
          <p className="mt-2 max-w-3xl text-sm text-slate-300">
            Compare eligible examinations, difficulty, and benefits — and jump straight into free study materials for any track.
          </p>
        </div>

        {interestQuery && (
          <button
            type="button"
            onClick={onClearInterest}
            className="btn-glass inline-flex cursor-pointer items-center gap-1.5 self-start rounded-lg px-3 py-2 text-xs font-medium whitespace-nowrap shrink-0 sm:self-auto"
          >
            <X className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Clear focus</span>
          </button>
        )}
      </section>

      {/* Frosted glass 4-column summary strip */}
      <section
        aria-label="Exam snapshot"
        className="glass-panel mt-6 grid grid-cols-2 divide-x divide-y divide-white/8 overflow-hidden rounded-2xl sm:grid-cols-4 sm:divide-y-0"
      >
        <div className="p-4 sm:p-5">
          <p className="text-xs text-slate-400">Eligible for you</p>
          <p className="mt-1 font-mono text-2xl font-medium text-white tabular-nums">
            {eligibleCount}
          </p>
        </div>
        <div className="p-4 sm:p-5">
          <p className="text-xs text-slate-400">Applications open</p>
          <p className="mt-1 font-mono text-2xl font-medium text-emerald-300 tabular-nums">
            {openCount}
          </p>
        </div>
        <div className="p-4 sm:p-5">
          <p className="text-xs text-slate-400">Next exam in</p>
          <p className="mt-1 font-mono text-2xl font-medium text-sky-300 tabular-nums">
            {nextExamDays !== null ? `${nextExamDays}d` : '—'}
          </p>
        </div>
        <div className="p-4 sm:p-5">
          <p className="text-xs text-slate-400">Showing results</p>
          <p className="mt-1 font-mono text-2xl font-medium text-indigo-300 tabular-nums">
            {results.length}
          </p>
        </div>
      </section>

      {/* Search & filter controls */}
      <section aria-label="Search and filter exams" className="mt-6 space-y-4">
        <div className="flex flex-col gap-3 md:flex-row">
          <div className="relative flex-1">
            <label htmlFor="exam-search" className="sr-only">
              Search exams, jobs, or skills
            </label>
            <Search
              className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400"
              aria-hidden="true"
            />
            <input
              id="exam-search"
              type="search"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="Search an exam, job role, or skill (e.g., GATE, Data Scientist, UPSC, SSC)..."
              className="glass-input w-full rounded-xl py-2.5 pr-4 pl-10 text-sm placeholder:text-slate-400"
            />
          </div>

          <div className="relative md:w-48">
            <select
              aria-label="Filter by city"
              value={city}
              onChange={(e) => onCityChange(e.target.value)}
              className="glass-input w-full appearance-none rounded-xl py-2.5 pr-9 pl-3.5 text-sm font-medium"
            >
              {EXAM_CITIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
            <ChevronDown
              className="pointer-events-none absolute top-1/2 right-3 h-4 w-4 -translate-y-1/2 text-slate-400"
              aria-hidden="true"
            />
          </div>

          <div className="relative md:w-48">
            <select
              aria-label="Sort exams"
              value={sortBy}
              onChange={(e) => onSortChange(e.target.value as SortOption)}
              className="glass-input w-full appearance-none rounded-xl py-2.5 pr-9 pl-3.5 text-sm font-medium"
            >
              <option value="match">Sort: Best Match</option>
              <option value="nearest">Sort: Nearest Exam</option>
              <option value="deadline">Sort: Deadline Soonest</option>
              <option value="difficulty">Sort: Difficulty</option>
            </select>
            <ChevronDown
              className="pointer-events-none absolute top-1/2 right-3 h-4 w-4 -translate-y-1/2 text-slate-400"
              aria-hidden="true"
            />
          </div>
        </div>

        {/* Category segmented control + eligible toggle */}
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <div
            role="tablist"
            aria-label="Exam categories"
            className="flex items-center gap-1 overflow-x-auto rounded-xl border border-white/12 bg-white/[0.04] p-1 backdrop-blur-md"
          >
            {CATEGORIES.map((cat) => {
              const active = category === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => onCategoryChange(cat)}
                  className={`cursor-pointer rounded-lg px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                    active
                      ? 'bg-sky-400 font-semibold text-slate-950'
                      : 'text-slate-300 hover:bg-white/[0.06] hover:text-white'
                  }`}
                >
                  {cat}
                </button>
              );
            })}
          </div>

          <label className="flex shrink-0 cursor-pointer items-center gap-2 text-xs font-medium text-slate-200">
            <input
              type="checkbox"
              checked={eligibleOnly}
              onChange={(e) => onEligibleOnlyChange(e.target.checked)}
              className="h-4 w-4 rounded border-white/30 bg-slate-900 accent-sky-400"
            />
            <span>Only eligible for {qualificationLabel}</span>
          </label>
        </div>
      </section>

      {/* Exam Results */}
      <section aria-label="Exam listings" className="mt-6 space-y-4">
        {results.length === 0 ? (
          <div className="glass-panel rounded-2xl p-10 text-center">
            <h2 className="text-lg font-semibold text-white">
              No exams match your current search
            </h2>
            <p className="mt-1.5 text-sm text-slate-300">
              Try turning off the qualification filter or searching one of these popular paths:
            </p>
            <div className="mt-4 flex flex-wrap justify-center gap-2">
              {POPULAR_SEARCH_SUGGESTIONS.slice(0, 6).map((term) => (
                <button
                  key={term}
                  type="button"
                  onClick={() => {
                    onEligibleOnlyChange(false);
                    onCategoryChange('All');
                    onSearchChange(term);
                  }}
                  className="btn-glass cursor-pointer rounded-lg px-3 py-1.5 text-xs font-medium"
                >
                  {term}
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={onResetFilters}
              className="btn-horizon mt-6 cursor-pointer rounded-lg px-5 py-2 text-xs"
            >
              Reset all filters
            </button>
          </div>
        ) : (
          results.map((result) => (
            <ExamListCard
              key={result.exam.id}
              result={result}
              isSaved={savedIds.includes(result.exam.id)}
              onToggleSave={onToggleSave}
              onOpenDetail={onOpenDetail}
            />
          ))
        )}
      </section>
    </div>
  );
}
