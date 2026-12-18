import { ArrowRight, Calendar, ChevronDown } from 'lucide-react';
import { EXAM_CITIES } from '../data/skills';
import type { ExamCategory, ExamMatchResult } from '../types';
import { formatCountdown } from '../utils/examEngine';

interface NearestExamsViewProps {
  results: ExamMatchResult[];
  city: string;
  eligibleOnly: boolean;
  onCityChange: (city: string) => void;
  onEligibleOnlyChange: (value: boolean) => void;
  onOpenDetail: (examId: string) => void;
}

const CATEGORY_STYLE: Record<ExamCategory, string> = {
  'College Entrance': 'text-violet-300',
  'M.Tech & PG': 'text-sky-300',
  Government: 'text-amber-300',
  'PSU & Tech Jobs': 'text-emerald-300',
};

const STATUS_STYLE: Record<ExamMatchResult['applicationStatus'], string> = {
  'Closing Soon': 'text-amber-300 font-semibold',
  Open: 'text-emerald-300 font-medium',
  Upcoming: 'text-slate-300',
  Closed: 'text-rose-300',
};

export function NearestExamsView({
  results,
  city,
  eligibleOnly,
  onCityChange,
  onEligibleOnlyChange,
  onOpenDetail,
}: NearestExamsViewProps) {
  return (
    <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6 sm:py-8">
      <div className="flex flex-col justify-between gap-4 border-b border-white/10 pb-6 md:flex-row md:items-end">
        <div>
          <h1 className="font-display text-3xl font-bold tracking-tight text-white">
            Nearest upcoming exams
          </h1>
          <p className="mt-1.5 max-w-2xl text-sm text-slate-300">
            Chronological schedule sorted by soonest exam date so you know which exams you can apply for and attempt right now.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <label className="flex cursor-pointer items-center gap-2 text-xs font-medium text-slate-200">
            <input
              type="checkbox"
              checked={eligibleOnly}
              onChange={(e) => onEligibleOnlyChange(e.target.checked)}
              className="h-4 w-4 rounded border-white/30 bg-slate-900 accent-sky-400"
            />
            <span>Eligible only</span>
          </label>

          <div className="relative">
            <select
              aria-label="Filter by exam center city"
              value={city}
              onChange={(e) => onCityChange(e.target.value)}
              className="glass-input appearance-none rounded-xl py-2 pr-8 pl-3 text-xs font-medium"
            >
              {EXAM_CITIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
            <ChevronDown
              className="pointer-events-none absolute top-1/2 right-2.5 h-3.5 w-3.5 -translate-y-1/2 text-slate-400"
              aria-hidden="true"
            />
          </div>
        </div>
      </div>

      {results.length === 0 ? (
        <div className="glass-panel mt-8 rounded-2xl p-10 text-center">
          <Calendar className="mx-auto h-8 w-8 text-sky-300/80" aria-hidden="true" />
          <p className="mt-3 text-base font-semibold text-white">
            No upcoming exams match these filters
          </p>
          <p className="mt-1 text-sm text-slate-300">
            Try switching to “All Cities / Online” or turning off “Eligible only”.
          </p>
        </div>
      ) : (
        <div className="glass-panel mt-6 overflow-hidden rounded-2xl">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[680px] text-left text-sm">
              <thead className="border-b border-white/10 bg-white/[0.04] text-xs font-semibold text-slate-300">
                <tr>
                  <th className="px-5 py-3.5">Exam date</th>
                  <th className="px-5 py-3.5">Examination</th>
                  <th className="px-5 py-3.5">Application status</th>
                  <th className="px-5 py-3.5">Difficulty</th>
                  <th className="px-5 py-3.5 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/8">
                {results.map((r) => (
                  <tr
                    key={r.exam.id}
                    className="transition-colors hover:bg-white/[0.04]"
                  >
                    <td className="px-5 py-4 align-top">
                      <p className="font-mono text-sm font-medium text-white tabular-nums whitespace-nowrap">
                        {r.exam.examDateDisplay}
                      </p>
                      <p className="mt-0.5 text-xs text-sky-300 tabular-nums">
                        {formatCountdown(r.daysUntilExam)}
                      </p>
                    </td>
                    <td className="px-5 py-4 align-top">
                      <button
                        type="button"
                        onClick={() => onOpenDetail(r.exam.id)}
                        className="cursor-pointer text-left font-semibold text-white transition-colors hover:text-sky-300"
                      >
                        {r.exam.name}
                      </button>
                      <p className="mt-0.5 text-xs text-slate-400">
                        <span className={CATEGORY_STYLE[r.exam.category]}>
                          {r.exam.category}
                        </span>{' '}
                        · {r.exam.mode}
                        {!r.isEligible ? ' · Different qualification' : ''}
                      </p>
                    </td>
                    <td className="px-5 py-4 align-top">
                      <p className={`text-xs ${STATUS_STYLE[r.applicationStatus]}`}>
                        {r.applicationStatus}
                      </p>
                      <p className="mt-0.5 font-mono text-xs text-slate-400 tabular-nums">
                        Ends {r.exam.applicationDeadline}
                      </p>
                    </td>
                    <td className="px-5 py-4 align-top text-xs text-slate-200">
                      {r.exam.difficulty}
                    </td>
                    <td className="px-5 py-4 text-right align-top">
                      <button
                        type="button"
                        onClick={() => onOpenDetail(r.exam.id)}
                        className="btn-horizon inline-flex cursor-pointer items-center gap-1 rounded-lg px-3.5 py-2 text-xs whitespace-nowrap"
                      >
                        <span>Details</span>
                        <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
