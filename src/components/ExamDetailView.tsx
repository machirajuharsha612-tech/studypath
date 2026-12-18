import {
  ArrowLeft,
  Bookmark,
  BookmarkCheck,
  BookOpen,
  Calendar,
  Check,
  ExternalLink,
  MapPin,
} from 'lucide-react';
import { SKILL_CATALOG } from '../data/skills';
import type { ExamCategory, ExamMatchResult } from '../types';
import { formatCountdown } from '../utils/examEngine';
import { SafeImage } from './SafeImage';

interface ExamDetailViewProps {
  result: ExamMatchResult;
  preferredCity: string;
  isSaved: boolean;
  onToggleSave: (examId: string) => void;
  onBack: () => void;
  onGetMaterial: (examId: string) => void;
}

function getSkillName(id: string): string {
  return SKILL_CATALOG.find((s) => s.id === id)?.name ?? id.replace(/-/g, ' ');
}

const CATEGORY_STYLE: Record<ExamCategory, string> = {
  'College Entrance': 'text-violet-300',
  'M.Tech & PG': 'text-sky-300',
  Government: 'text-amber-300',
  'PSU & Tech Jobs': 'text-emerald-300',
};

const DIFFICULTY_STYLE: Record<ExamMatchResult['exam']['difficulty'], string> = {
  Moderate: 'text-emerald-300',
  High: 'text-amber-300',
  'Very High': 'text-rose-300',
};

export function ExamDetailView({
  result,
  preferredCity,
  isSaved,
  onToggleSave,
  onBack,
  onGetMaterial,
}: ExamDetailViewProps) {
  const {
    exam,
    isEligible,
    matchedSkills,
    missingSkills,
    daysUntilExam,
    daysUntilDeadline,
    applicationStatus,
  } = result;

  const isCityAvailable =
    preferredCity === 'All Cities / Online' || exam.cities.includes(preferredCity);

  return (
    <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6 sm:py-8">
      <button
        type="button"
        onClick={onBack}
        className="mb-5 inline-flex cursor-pointer items-center gap-1.5 text-sm font-medium text-sky-300 transition-colors hover:text-sky-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-400"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        <span>Back to exams</span>
      </button>

      {/* Hero summary split */}
      <section className="glass-panel grid grid-cols-1 items-stretch gap-8 rounded-2xl p-6 sm:p-8 lg:grid-cols-12">
        <div className="flex flex-col justify-between lg:col-span-7">
          <div>
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-400">
              <span className={`font-semibold ${CATEGORY_STYLE[exam.category]}`}>
                {exam.category}
              </span>
              <span aria-hidden="true">·</span>
              <span>{exam.conductingBody}</span>
              <span aria-hidden="true">·</span>
              <span className={DIFFICULTY_STYLE[exam.difficulty]}>
                {exam.difficulty} difficulty
              </span>
            </div>

            <h1 className="font-display mt-3 text-3xl font-bold tracking-tight text-white sm:text-4xl">
              {exam.name}
            </h1>

            <p className="mt-3 max-w-2xl text-base leading-relaxed text-slate-300">
              {exam.summary}
            </p>

            <div className="mt-5 text-sm text-slate-200">
              <span className="font-semibold text-white">Best for:</span>{' '}
              {exam.targetRoles.join(', ')}
            </div>
          </div>

          <div className="mt-7 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => onGetMaterial(exam.id)}
              className="btn-horizon inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded-xl px-6 py-3 text-sm tracking-wide whitespace-nowrap shrink-0"
            >
              <BookOpen className="h-4 w-4" aria-hidden="true" />
              <span>GET THE MATERIAL</span>
            </button>

            <button
              type="button"
              onClick={() => onToggleSave(exam.id)}
              aria-pressed={isSaved}
              className={`inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded-xl border px-4 py-2.5 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-400 whitespace-nowrap shrink-0 ${
                isSaved
                  ? 'border-sky-300/60 bg-sky-400/20 text-sky-100'
                  : 'border-white/15 bg-white/[0.05] text-slate-200 hover:border-sky-300/45 hover:text-white'
              }`}
            >
              {isSaved ? (
                <BookmarkCheck className="h-4 w-4" aria-hidden="true" />
              ) : (
                <Bookmark className="h-4 w-4" aria-hidden="true" />
              )}
              <span>{isSaved ? 'Saved' : 'Save Exam'}</span>
            </button>

            <a
              href={exam.officialUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl px-3 py-2 text-sm font-medium text-sky-300 transition-colors hover:text-sky-200 whitespace-nowrap shrink-0"
            >
              <span>Official portal</span>
              <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
            </a>
          </div>
        </div>

        <div className="overflow-hidden rounded-xl border border-white/12 lg:col-span-5">
          <div className="relative h-56 w-full lg:h-full">
            <SafeImage
              src={exam.imageUrl}
              alt={`${exam.name} preparation desk and study guide`}
              fallbackLabel={exam.shortName}
            />
            <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#081224]/75 via-transparent to-sky-400/10" />
          </div>
        </div>
      </section>

      {/* Full-width 4-column key schedule & format strip */}
      <section
        aria-label="Exam schedule and format summary"
        className="glass-panel mt-6 grid grid-cols-1 divide-y divide-white/8 overflow-hidden rounded-2xl sm:grid-cols-2 sm:divide-x lg:grid-cols-4 lg:divide-y-0"
      >
        <div className="p-5">
          <p className="text-xs font-medium text-slate-400">Exam date</p>
          <p className="mt-1 font-mono text-base font-medium text-white tabular-nums">
            {exam.examDateDisplay}
          </p>
          <p className="mt-0.5 text-xs text-sky-300 tabular-nums">
            {formatCountdown(daysUntilExam)}
          </p>
        </div>
        <div className="p-5">
          <p className="text-xs font-medium text-slate-400">Application deadline</p>
          <p className="mt-1 font-mono text-base font-medium text-white tabular-nums">
            {exam.applicationWindowDisplay}
          </p>
          <p className="mt-0.5 text-xs text-emerald-300 tabular-nums">
            {applicationStatus}
            {daysUntilDeadline >= 0 ? ` (${daysUntilDeadline} days left)` : ''}
          </p>
        </div>
        <div className="p-5">
          <p className="text-xs font-medium text-slate-400">Conducted as</p>
          <p className="mt-1 text-base font-semibold text-white">{exam.mode}</p>
          <p className="mt-0.5 text-xs text-slate-300">{exam.duration}</p>
        </div>
        <div className="p-5">
          <p className="text-xs font-medium text-slate-400">Difficulty level</p>
          <p className={`mt-1 text-base font-semibold ${DIFFICULTY_STYLE[exam.difficulty]}`}>
            {exam.difficulty}
          </p>
          <p className="mt-0.5 text-xs text-slate-300">
            Result: {exam.resultDisplay}
          </p>
        </div>
      </section>

      {/* Main content columns */}
      <div className="mt-8 grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="space-y-6 lg:col-span-8">
          <section className="glass-panel rounded-2xl p-6">
            <h2 className="text-xl font-semibold tracking-tight text-white">
              How the exam is conducted
            </h2>
            <dl className="mt-5 divide-y divide-white/8 text-sm">
              <div className="grid grid-cols-1 gap-1 py-3 sm:grid-cols-3">
                <dt className="font-medium text-slate-400">Total marks &amp; format</dt>
                <dd className="text-slate-100 sm:col-span-2">{exam.totalMarks}</dd>
              </div>
              <div className="grid grid-cols-1 gap-1 py-3 sm:grid-cols-3">
                <dt className="font-medium text-slate-400">Marking scheme</dt>
                <dd className="text-slate-100 sm:col-span-2">{exam.markingScheme}</dd>
              </div>
              <div className="grid grid-cols-1 gap-1 py-3 sm:grid-cols-3">
                <dt className="font-medium text-slate-400">Selection stages</dt>
                <dd className="text-slate-100 sm:col-span-2">
                  <ol className="list-decimal space-y-1 pl-4">
                    {exam.stages.map((stage) => (
                      <li key={stage}>{stage}</li>
                    ))}
                  </ol>
                </dd>
              </div>
              <div className="grid grid-cols-1 gap-1 py-3 sm:grid-cols-3">
                <dt className="font-medium text-slate-400">Exam sections</dt>
                <dd className="text-slate-100 sm:col-span-2">
                  <ul className="list-disc space-y-1 pl-4">
                    {exam.sections.map((section) => (
                      <li key={section}>{section}</li>
                    ))}
                  </ul>
                </dd>
              </div>
              <div className="grid grid-cols-1 gap-1 py-3 sm:grid-cols-3">
                <dt className="font-medium text-slate-400">Competition insight</dt>
                <dd className="text-slate-300 sm:col-span-2">{exam.competitionNote}</dd>
              </div>
            </dl>
          </section>

          <section className="glass-panel rounded-2xl p-6">
            <h2 className="text-xl font-semibold tracking-tight text-white">
              What you need to learn
            </h2>
            <p className="mt-1.5 text-sm text-slate-300">
              Core syllabus topics required to clear this exam with confidence.
            </p>
            <ul className="mt-5 divide-y divide-white/8">
              {exam.topicsToLearn.map((topic, idx) => (
                <li key={topic} className="flex items-start gap-3 py-3 text-sm text-slate-100">
                  <span className="font-mono text-xs font-medium text-sky-300 tabular-nums pt-0.5">
                    {String(idx + 1).padStart(2, '0')}
                  </span>
                  <span>{topic}</span>
                </li>
              ))}
            </ul>
          </section>

          <section className="glass-panel rounded-2xl p-6">
            <h2 className="text-xl font-semibold tracking-tight text-white">
              Benefits if you clear it
            </h2>
            <p className="mt-1.5 text-sm font-medium text-sky-300">
              Typical outcome: {exam.compensationOrOutcome}
            </p>
            <ul className="mt-4 space-y-2.5">
              {exam.benefits.map((benefit) => (
                <li key={benefit} className="flex items-start gap-2.5 text-sm text-slate-200">
                  <Check
                    className="mt-0.5 h-4 w-4 shrink-0 text-emerald-300"
                    aria-hidden="true"
                  />
                  <span>{benefit}</span>
                </li>
              ))}
            </ul>
          </section>
        </div>

        {/* Side panel */}
        <aside className="space-y-6 lg:col-span-4">
          <div className="glass-panel rounded-2xl p-6">
            <h2 className="text-base font-semibold text-white">
              Your skill readiness
            </h2>
            <p className="mt-1 text-xs text-slate-400">
              Based on the skills selected in your profile.
            </p>

            {matchedSkills.length > 0 && (
              <div className="mt-4">
                <p className="text-xs font-semibold text-emerald-300">
                  Already matched ({matchedSkills.length})
                </p>
                <ul className="mt-1.5 space-y-1 text-sm text-slate-200">
                  {matchedSkills.map((id) => (
                    <li key={id} className="flex items-center gap-2">
                      <Check className="h-3.5 w-3.5 text-emerald-300" aria-hidden="true" />
                      <span>{getSkillName(id)}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {missingSkills.length > 0 && (
              <div className="mt-4">
                <p className="text-xs font-semibold text-sky-200">
                  Recommended to learn ({missingSkills.length})
                </p>
                <ul className="mt-1.5 space-y-1 text-sm text-slate-300">
                  {missingSkills.map((id) => (
                    <li key={id}>· {getSkillName(id)}</li>
                  ))}
                </ul>
              </div>
            )}

            <button
              type="button"
              onClick={() => onGetMaterial(exam.id)}
              className="btn-horizon mt-6 flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl px-4 py-3 text-sm tracking-wide"
            >
              <BookOpen className="h-4 w-4" aria-hidden="true" />
              <span>GET THE MATERIAL</span>
            </button>
          </div>

          <div className="glass-panel rounded-2xl p-6">
            <h2 className="text-base font-semibold text-white">
              Eligibility &amp; age limit
            </h2>
            <p className="mt-2 text-xs font-medium text-slate-300">
              Profile status:{' '}
              <span className={isEligible ? 'text-emerald-300' : 'text-amber-300'}>
                {isEligible
                  ? 'Matches your selected qualification'
                  : 'Requires a different qualification'}
              </span>
            </p>
            <p className="mt-3 text-sm leading-relaxed text-slate-300">
              {exam.eligibilityDetails}
            </p>
            <p className="mt-3 border-t border-white/10 pt-3 text-xs text-slate-300">
              <strong className="font-semibold text-white">Age limit:</strong>{' '}
              {exam.ageLimit}
            </p>
          </div>

          <div className="glass-panel rounded-2xl p-6">
            <h2 className="flex items-center gap-1.5 text-base font-semibold text-white">
              <MapPin className="h-4 w-4 text-sky-300" aria-hidden="true" />
              <span>Exam centers</span>
            </h2>
            {preferredCity !== 'All Cities / Online' && (
              <p
                className={`mt-2 text-xs font-medium ${
                  isCityAvailable ? 'text-emerald-300' : 'text-amber-300'
                }`}
              >
                {isCityAvailable
                  ? `Available in ${preferredCity}`
                  : `Check nearby centers (not listed for ${preferredCity})`}
              </p>
            )}
            <p className="mt-2.5 text-xs leading-relaxed text-slate-300">
              {exam.cities.join(' · ')}
            </p>
            <p className="mt-3 flex items-center gap-1.5 text-xs text-slate-400">
              <Calendar className="h-3.5 w-3.5 text-sky-300/80" aria-hidden="true" />
              <span>Admit cards typically release 2–3 weeks before exam day.</span>
            </p>
          </div>
        </aside>
      </div>
    </div>
  );
}
