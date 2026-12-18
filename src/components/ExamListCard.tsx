import { ArrowRight, Bookmark, BookmarkCheck } from 'lucide-react';
import { SKILL_CATALOG } from '../data/skills';
import type { ExamCategory, ExamMatchResult } from '../types';
import { formatCountdown } from '../utils/examEngine';

interface ExamListCardProps {
  result: ExamMatchResult;
  isSaved: boolean;
  onToggleSave: (examId: string) => void;
  onOpenDetail: (examId: string) => void;
}

const CATEGORY_TEXT_CLASS: Record<ExamCategory, string> = {
  'College Entrance': 'text-violet-300',
  'M.Tech & PG': 'text-sky-300',
  Government: 'text-amber-300',
  'PSU & Tech Jobs': 'text-emerald-300',
};

const DIFFICULTY_TEXT_CLASS: Record<ExamMatchResult['exam']['difficulty'], string> = {
  Moderate: 'text-emerald-300',
  High: 'text-amber-300',
  'Very High': 'text-rose-300',
};

const STATUS_TEXT_CLASS: Record<ExamMatchResult['applicationStatus'], string> = {
  'Closing Soon': 'text-amber-300 font-semibold',
  Open: 'text-emerald-300 font-medium',
  Upcoming: 'text-slate-300',
  Closed: 'text-rose-300',
};

function getSkillName(id: string): string {
  return SKILL_CATALOG.find((s) => s.id === id)?.name ?? id.replace(/-/g, ' ');
}

export function ExamListCard({
  result,
  isSaved,
  onToggleSave,
  onOpenDetail,
}: ExamListCardProps) {
  const { exam, isEligible, matchedSkills, missingSkills, daysUntilExam, applicationStatus } =
    result;

  return (
    <article className="glass-panel glass-panel-hover flex flex-col justify-between gap-5 rounded-2xl p-5 sm:flex-row sm:items-start sm:p-6">
      <div className="min-w-0 flex-1">
        {/* Clean unboxed metadata line */}
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-400">
          <span className={`font-semibold ${CATEGORY_TEXT_CLASS[exam.category]}`}>
            {exam.category}
          </span>
          <span aria-hidden="true">·</span>
          <span>{exam.mode}</span>
          <span aria-hidden="true">·</span>
          <span className={DIFFICULTY_TEXT_CLASS[exam.difficulty]}>
            {exam.difficulty} difficulty
          </span>
          {!isEligible && (
            <>
              <span aria-hidden="true">·</span>
              <span className="text-slate-400">Different qualification required</span>
            </>
          )}
        </div>

        {/* Title */}
        <h3 className="mt-2 text-lg font-semibold tracking-tight text-white sm:text-xl">
          <button
            type="button"
            onClick={() => onOpenDetail(exam.id)}
            className="cursor-pointer text-left transition-colors hover:text-sky-300 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-400"
          >
            {exam.name}
          </button>
        </h3>

        <p className="mt-1.5 max-w-2xl text-sm text-slate-300 line-clamp-2">
          {exam.summary}
        </p>

        {/* Key outcomes & skill match summary */}
        <div className="mt-4 flex flex-col gap-1.5 text-xs text-slate-300 sm:flex-row sm:flex-wrap sm:items-center sm:gap-x-4">
          <span>
            <strong className="font-semibold text-slate-100">Outcome:</strong>{' '}
            {exam.compensationOrOutcome}
          </span>
          {matchedSkills.length > 0 && (
            <span className="text-emerald-300">
              Matched: {matchedSkills.length}/{exam.requiredSkills.length} skills
            </span>
          )}
          {missingSkills.length > 0 && (
            <span className="text-slate-300/90">
              Learn next:{' '}
              {missingSkills
                .slice(0, 2)
                .map(getSkillName)
                .join(', ')}
              {missingSkills.length > 2 ? ` +${missingSkills.length - 2}` : ''}
            </span>
          )}
        </div>
      </div>

      {/* Right column: Date, countdown, and clean actions */}
      <div className="flex shrink-0 flex-row items-center justify-between gap-4 border-t border-white/10 pt-4 sm:w-52 sm:flex-col sm:items-end sm:border-t-0 sm:pt-0">
        <div className="sm:text-right">
          <p className="font-mono text-sm font-medium text-white tabular-nums">
            {exam.examDateDisplay}
          </p>
          <p className="mt-0.5 text-xs text-slate-400 tabular-nums">
            {formatCountdown(daysUntilExam)}
            <span aria-hidden="true"> · </span>
            <span className={STATUS_TEXT_CLASS[applicationStatus]}>
              {applicationStatus}
            </span>
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => onToggleSave(exam.id)}
            aria-label={isSaved ? `Remove ${exam.name} from saved` : `Save ${exam.name}`}
            aria-pressed={isSaved}
            className={`inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-xl border transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-400 ${
              isSaved
                ? 'border-sky-300/60 bg-sky-400/20 text-sky-200'
                : 'border-white/14 bg-white/[0.05] text-slate-300 hover:border-sky-300/45 hover:text-white'
            }`}
          >
            {isSaved ? (
              <BookmarkCheck className="h-4 w-4" aria-hidden="true" />
            ) : (
              <Bookmark className="h-4 w-4" aria-hidden="true" />
            )}
          </button>

          <button
            type="button"
            onClick={() => onOpenDetail(exam.id)}
            className="btn-horizon inline-flex h-10 cursor-pointer items-center gap-1.5 rounded-xl px-4 text-xs whitespace-nowrap shrink-0"
          >
            <span>View Details</span>
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>
      </div>
    </article>
  );
}
