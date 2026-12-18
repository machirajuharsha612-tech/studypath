import { ExternalLink } from 'lucide-react';
import type { SkillLearningStatus, SkillResource } from '../types';
import type { PrioritizedSkill } from '../utils/examEngine';

interface SkillRoadmapViewProps {
  roadmap: PrioritizedSkill[];
  qualificationLabel: string;
  onStatusChange: (skillId: string, status: SkillLearningStatus) => void;
  onOpenExam: (examId: string) => void;
}

const STATUS_OPTIONS: { id: SkillLearningStatus; label: string }[] = [
  { id: 'not_started', label: 'To learn' },
  { id: 'learning', label: 'Learning' },
  { id: 'learned', label: 'Learned' },
];

const DOMAIN_COLOR: Record<SkillResource['domain'], string> = {
  'Core Engineering': 'text-sky-300',
  'Software & Data': 'text-emerald-300',
  'Aptitude & Reasoning': 'text-amber-300',
  'General Studies': 'text-rose-300',
  'Science & Math': 'text-violet-300',
};

export function SkillRoadmapView({
  roadmap,
  qualificationLabel,
  onStatusChange,
  onOpenExam,
}: SkillRoadmapViewProps) {
  const learnedCount = roadmap.filter((r) => r.status === 'learned').length;
  const learningCount = roadmap.filter((r) => r.status === 'learning').length;

  return (
    <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6 sm:py-8">
      <div className="flex flex-col justify-between gap-4 border-b border-white/10 pb-6 md:flex-row md:items-end">
        <div>
          <h1 className="font-display text-3xl font-bold tracking-tight text-white">
            In-demand skill roadmap
          </h1>
          <p className="mt-1.5 max-w-2xl text-sm text-slate-300">
            Skills needed across exams and careers matching{' '}
            <strong className="font-semibold text-white">{qualificationLabel}</strong>, ranked by how many opportunities each skill unlocks.
          </p>
        </div>

        <div className="flex items-center gap-4 text-xs text-slate-300 tabular-nums">
          <span>
            <strong className="font-semibold text-emerald-300">{learnedCount}</strong> learned
          </span>
          <span aria-hidden="true">·</span>
          <span>
            <strong className="font-semibold text-sky-300">{learningCount}</strong> in progress
          </span>
          <span aria-hidden="true">·</span>
          <span>
            <strong className="font-semibold text-white">{roadmap.length - learnedCount}</strong> remaining
          </span>
        </div>
      </div>

      <div className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-2">
        {roadmap.map(({ skill, examsNeedingIt, status }) => (
          <article
            key={skill.id}
            className="glass-panel glass-panel-hover flex flex-col justify-between rounded-2xl p-5 sm:p-6"
          >
            <div>
              <div className="flex items-center justify-between gap-2 text-xs">
                <span className={`font-medium ${DOMAIN_COLOR[skill.domain]}`}>
                  {skill.domain}
                </span>
                <span className="font-mono text-slate-400 tabular-nums">
                  ~{skill.estimatedWeeks} weeks
                </span>
              </div>

              <h2 className="mt-2 text-lg font-semibold text-white">
                {skill.name}
              </h2>

              <p className="mt-1.5 text-sm leading-relaxed text-slate-300">
                {skill.demandNote}
              </p>

              <p className="mt-3 text-xs text-slate-300">
                <strong className="font-medium text-white">Unlocks:</strong>{' '}
                {examsNeedingIt.slice(0, 4).map((e, i) => (
                  <span key={e.id}>
                    {i > 0 && ', '}
                    <button
                      type="button"
                      onClick={() => onOpenExam(e.id)}
                      className="cursor-pointer text-sky-300 hover:underline"
                    >
                      {e.shortName}
                    </button>
                  </span>
                ))}
              </p>
            </div>

            <div className="mt-5 flex flex-col gap-3 border-t border-white/10 pt-4 sm:flex-row sm:items-center sm:justify-between">
              <a
                href={skill.tutorialUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-sky-300 transition-colors hover:text-sky-200"
              >
                <span>{skill.tutorialProvider}: Start free guide</span>
                <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
              </a>

              <div
                role="group"
                aria-label={`Status for ${skill.name}`}
                className="flex items-center gap-1 rounded-lg border border-white/12 bg-slate-950/45 p-1"
              >
                {STATUS_OPTIONS.map((opt) => {
                  const active = status === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => onStatusChange(skill.id, opt.id)}
                      aria-pressed={active}
                      className={`cursor-pointer rounded-md px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                        active
                          ? opt.id === 'learned'
                            ? 'bg-emerald-400 font-semibold text-slate-950'
                            : 'bg-sky-400 font-semibold text-slate-950'
                          : 'text-slate-300 hover:text-white'
                      }`}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}
