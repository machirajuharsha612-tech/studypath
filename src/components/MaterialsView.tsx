import { ArrowLeft, CheckSquare, ExternalLink, FileText, Square } from 'lucide-react';
import type { ExamMatchResult } from '../types';
import { calculateStudyProgress, formatCountdown } from '../utils/examEngine';

interface MaterialsViewProps {
  result: ExamMatchResult;
  checkedItemIds: string[];
  onToggleCheckedItem: (itemId: string) => void;
  onBackToDetail: () => void;
}

export function MaterialsView({
  result,
  checkedItemIds,
  onToggleCheckedItem,
  onBackToDetail,
}: MaterialsViewProps) {
  const { exam, daysUntilExam } = result;

  const checklistItems = [
    ...exam.materials.map((m) => ({
      id: `mat:${exam.id}:${m.id}`,
      label: `${m.title} — ${m.topic}`,
      kind: 'Essential Book',
    })),
    ...exam.tutorials.map((t) => ({
      id: `tut:${exam.id}:${t.id}`,
      label: `${t.title} (${t.provider})`,
      kind: 'Online Tutorial',
    })),
  ];

  const validIds = checklistItems.map((i) => i.id);
  const progress = calculateStudyProgress(checklistItems.length, checkedItemIds, validIds);

  return (
    <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6 sm:py-8">
      <button
        type="button"
        onClick={onBackToDetail}
        className="mb-5 inline-flex cursor-pointer items-center gap-1.5 text-sm font-medium text-sky-300 transition-colors hover:text-sky-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-400"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        <span>Back to {exam.shortName} overview</span>
      </button>

      {/* Header & progress summary */}
      <section className="glass-panel rounded-2xl p-6 sm:p-8">
        <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
          <div>
            <p className="text-xs font-medium text-sky-300">
              Study Materials &amp; Tutorial Links
            </p>
            <h1 className="font-display mt-2 text-3xl font-bold tracking-tight text-white sm:text-4xl">
              {exam.name}
            </h1>
            <div className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-300">
              <span className="font-mono text-white tabular-nums">{exam.examDateDisplay}</span>
              <span aria-hidden="true">·</span>
              <span className="text-sky-300 tabular-nums">{formatCountdown(daysUntilExam)}</span>
              <span aria-hidden="true">·</span>
              <span>{exam.mode}</span>
              <span aria-hidden="true">·</span>
              <span>{exam.difficulty} difficulty</span>
            </div>
          </div>

          <div className="w-full md:w-72">
            <div className="flex items-center justify-between text-xs font-medium text-slate-200">
              <span>Preparation progress</span>
              <span className="font-mono text-sky-300 tabular-nums">
                {progress.completed}/{progress.total} ({progress.percent}%)
              </span>
            </div>
            <div
              className="mt-2 h-2 w-full overflow-hidden rounded-full bg-white/10"
              role="progressbar"
              aria-valuenow={progress.percent}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-label="Study material completion progress"
            >
              <div
                className="h-full origin-left rounded-full bg-gradient-to-r from-sky-400 via-teal-300 to-emerald-400 transition-transform duration-200"
                style={{ transform: `scaleX(${progress.percent / 100})` }}
              />
            </div>
          </div>
        </div>

        {/* Official quick links */}
        <div className="mt-6 flex flex-wrap items-center gap-3 border-t border-white/10 pt-5">
          <a
            href={exam.officialUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="btn-horizon inline-flex min-h-[40px] items-center gap-2 rounded-xl px-4 py-2 text-xs whitespace-nowrap shrink-0"
          >
            <span>Official Syllabus &amp; Portal</span>
            <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
          </a>
          <a
            href={exam.previousPapersUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="btn-glass inline-flex min-h-[40px] items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold whitespace-nowrap shrink-0"
          >
            <FileText className="h-3.5 w-3.5 text-sky-300" aria-hidden="true" />
            <span>Previous Year Papers</span>
            <ExternalLink className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
          </a>
        </div>
      </section>

      <div className="mt-8 grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="space-y-6 lg:col-span-8">
          <section className="glass-panel rounded-2xl p-6">
            <h2 className="text-xl font-semibold tracking-tight text-white">
              Online tutorial links
            </h2>
            <p className="mt-1 text-sm text-slate-300">
              Direct free courses, written guides, and practice banks mapped to each topic.
            </p>
            <ul className="mt-5 divide-y divide-white/8">
              {exam.tutorials.map((tut) => {
                const checkId = `tut:${exam.id}:${tut.id}`;
                const done = checkedItemIds.includes(checkId);
                return (
                  <li
                    key={tut.id}
                    className="flex flex-col justify-between gap-3 py-4 sm:flex-row sm:items-center"
                  >
                    <div className="flex min-w-0 items-start gap-3">
                      <button
                        type="button"
                        onClick={() => onToggleCheckedItem(checkId)}
                        aria-label={`Mark ${tut.title} as ${done ? 'incomplete' : 'completed'}`}
                        aria-pressed={done}
                        className="mt-0.5 cursor-pointer text-slate-400 transition-colors hover:text-sky-300 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-400"
                      >
                        {done ? (
                          <CheckSquare className="h-5 w-5 text-emerald-300" aria-hidden="true" />
                        ) : (
                          <Square className="h-5 w-5" aria-hidden="true" />
                        )}
                      </button>
                      <div className="min-w-0">
                        <a
                          href={tut.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className={`inline-flex items-center gap-1.5 text-sm font-semibold transition-colors hover:text-sky-300 ${
                            done ? 'text-slate-500 line-through' : 'text-white'
                          }`}
                        >
                          <span>{tut.title}</span>
                          <ExternalLink className="h-3.5 w-3.5 shrink-0 text-sky-300/75" aria-hidden="true" />
                        </a>
                        <p className="mt-0.5 text-xs text-slate-400">
                          {tut.provider} · {tut.topic} · {tut.format}
                          {tut.isFree ? ' · Free' : ''}
                        </p>
                      </div>
                    </div>

                    <a
                      href={tut.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="btn-glass inline-flex h-9 shrink-0 items-center justify-center rounded-lg px-3.5 text-xs font-semibold text-sky-200 hover:text-white whitespace-nowrap"
                    >
                      Open link
                    </a>
                  </li>
                );
              })}
            </ul>
          </section>

          <section className="glass-panel rounded-2xl p-6">
            <h2 className="text-xl font-semibold tracking-tight text-white">
              Essential books &amp; study materials
            </h2>
            <p className="mt-1 text-sm text-slate-300">
              Track what you have collected or finished covering.
            </p>
            <ul className="mt-5 divide-y divide-white/8">
              {exam.materials.map((book) => {
                const checkId = `mat:${exam.id}:${book.id}`;
                const done = checkedItemIds.includes(checkId);
                return (
                  <li key={book.id} className="flex items-start gap-3 py-4">
                    <button
                      type="button"
                      onClick={() => onToggleCheckedItem(checkId)}
                      aria-label={`Mark ${book.title} as ${done ? 'incomplete' : 'completed'}`}
                      aria-pressed={done}
                      className="mt-0.5 cursor-pointer text-slate-400 transition-colors hover:text-sky-300 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-400"
                    >
                      {done ? (
                        <CheckSquare className="h-5 w-5 text-emerald-300" aria-hidden="true" />
                      ) : (
                        <Square className="h-5 w-5" aria-hidden="true" />
                      )}
                    </button>
                    <div className="min-w-0 flex-1">
                      <p
                        className={`text-sm font-semibold ${
                          done ? 'text-slate-500 line-through' : 'text-white'
                        }`}
                      >
                        {book.title}
                      </p>
                      <p className="mt-0.5 text-xs text-slate-400">
                        {book.author} · {book.topic} · {book.priority}
                      </p>
                      <p className="mt-1.5 text-xs leading-relaxed text-slate-300">
                        {book.note}
                      </p>
                    </div>
                  </li>
                );
              })}
            </ul>
          </section>
        </div>

        <aside className="space-y-6 lg:col-span-4">
          <div className="glass-panel rounded-2xl p-6">
            <h2 className="text-base font-semibold text-white">
              Suggested study plan
            </h2>
            <ol className="mt-4 divide-y divide-white/8">
              {exam.studyPlan.map((phase) => (
                <li key={phase.weekRange} className="py-3.5 first:pt-0 last:pb-0">
                  <p className="font-mono text-xs font-medium text-sky-300">
                    {phase.weekRange}
                  </p>
                  <p className="mt-1 text-sm font-medium text-white">
                    {phase.focus}
                  </p>
                  <p className="mt-0.5 text-xs text-slate-400">
                    Goal: {phase.deliverable}
                  </p>
                </li>
              ))}
            </ol>
          </div>

          <div className="glass-panel rounded-2xl p-6">
            <h2 className="text-base font-semibold text-white">
              Quick exam reminder
            </h2>
            <dl className="mt-3 space-y-2.5 text-xs">
              <div>
                <dt className="text-slate-400">Duration &amp; marks</dt>
                <dd className="font-medium text-white">
                  {exam.duration} · {exam.totalMarks}
                </dd>
              </div>
              <div>
                <dt className="text-slate-400">Marking scheme</dt>
                <dd className="text-slate-300">{exam.markingScheme}</dd>
              </div>
              <div>
                <dt className="text-slate-400">If you clear it</dt>
                <dd className="font-medium text-emerald-300">
                  {exam.compensationOrOutcome}
                </dd>
              </div>
            </dl>
          </div>
        </aside>
      </div>
    </div>
  );
}
