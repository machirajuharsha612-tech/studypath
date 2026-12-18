import { useState } from 'react';
import { ArrowLeft, ArrowRight, Check, ChevronDown, Compass, Search } from 'lucide-react';
import {
  EXAM_CITIES,
  POPULAR_SEARCH_SUGGESTIONS,
  QUALIFICATIONS,
  SKILL_CATALOG,
} from '../data/skills';
import type { QualificationId, UserProfile } from '../types';
import { SafeImage } from './SafeImage';

interface OnboardingWizardProps {
  initialProfile: UserProfile;
  onComplete: (profile: UserProfile) => void;
  onSkipToExplore: () => void;
}

const HERO_IMAGE = '/src/assets/images/hero_campus_study_1797613535630.jpg';

export function OnboardingWizard({
  initialProfile,
  onComplete,
  onSkipToExplore,
}: OnboardingWizardProps) {
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [qualification, setQualification] = useState<QualificationId>(
    initialProfile.qualification,
  );
  const [skills, setSkills] = useState<string[]>(initialProfile.skills);
  const [interestQuery, setInterestQuery] = useState<string>(
    initialProfile.interestQuery,
  );
  const [preferredCity, setPreferredCity] = useState<string>(
    initialProfile.preferredCity,
  );
  const [customSkillInput, setCustomSkillInput] = useState('');

  const toggleSkill = (skillId: string) => {
    setSkills((prev) =>
      prev.includes(skillId) ? prev.filter((id) => id !== skillId) : [...prev, skillId],
    );
  };

  const handleAddCustomSkill = () => {
    const cleaned = customSkillInput.trim();
    if (!cleaned) return;
    const normalized = cleaned.toLowerCase().replace(/\s+/g, '-');
    if (!skills.includes(normalized)) {
      setSkills((prev) => [...prev, normalized]);
    }
    setCustomSkillInput('');
  };

  const handleFinish = (overrideInterest?: string) => {
    onComplete({
      qualification,
      skills,
      interestQuery:
        overrideInterest !== undefined ? overrideInterest : interestQuery.trim(),
      preferredCity,
      onboardingComplete: true,
    });
  };

  return (
    <div className="glass-horizon-bg relative min-h-screen overflow-x-clip text-slate-100">
      {/* Subtle atmospheric horizon light band */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-72 bg-gradient-to-b from-sky-400/10 via-indigo-400/5 to-transparent"
      />

      {/* Clean frosted top bar */}
      <header className="relative z-20 border-b border-white/10 bg-[#0b1324]/70 backdrop-blur-xl">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-8 px-4 py-4 sm:px-6">
          <span className="font-display text-xl font-bold tracking-tight text-white whitespace-nowrap shrink-0">
            ExamPath
          </span>
          <button
            type="button"
            onClick={onSkipToExplore}
            className="btn-glass cursor-pointer rounded-lg px-3.5 py-2 text-xs font-medium focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-400 whitespace-nowrap shrink-0 sm:text-sm"
          >
            Browse all exams
          </button>
        </div>
      </header>

      <main className="relative z-10 mx-auto grid max-w-6xl grid-cols-1 items-stretch gap-8 px-4 py-10 sm:px-6 lg:grid-cols-12 lg:py-14">
        {/* Left editorial column with serene frosted campus study visual */}
        <div className="flex flex-col justify-between gap-7 lg:col-span-5">
          <div>
            <p className="font-mono text-xs font-medium text-sky-300 tabular-nums">
              Step {step} of 3
            </p>
            <h1 className="font-display mt-3 text-3xl font-bold leading-[1.12] tracking-tight text-white sm:text-4xl">
              Find the right exam for your qualifications and skills.
            </h1>
            <p className="mt-4 max-w-md text-[15px] leading-relaxed text-slate-300">
              Answer three quick questions to discover upcoming college entrance,
              M.Tech, government, and technical exams near you — complete with
              study materials, online focus tools, and project tracking.
            </p>
          </div>

          <div className="glass-panel overflow-hidden rounded-2xl p-2">
            <div className="relative h-60 overflow-hidden rounded-xl sm:h-64">
              <SafeImage
                src={HERO_IMAGE}
                alt="Calm university library study desk overlooking soft daylight"
                fallbackLabel="ExamPath Study Workspace"
                className="h-full w-full object-cover"
              />
              <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#081224]/85 via-[#081224]/25 to-transparent" />
              <div className="absolute inset-x-0 bottom-0 p-4">
                <p className="text-sm font-semibold text-white">
                  One calm workspace for exam prep
                </p>
                <p className="mt-0.5 text-xs text-slate-200/85">
                  14 exam tracks · Study room timer · Saved projects &amp; reminders
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Right interactive frosted glass questionnaire */}
        <section
          aria-label="Student profile setup"
          className="glass-panel flex flex-col justify-between rounded-2xl p-6 sm:p-8 lg:col-span-7"
        >
          {/* Horizon progress indicator */}
          <div className="mb-7 flex items-center gap-2.5" aria-hidden="true">
            {[1, 2, 3].map((idx) => (
              <div
                key={idx}
                className={`h-1.5 flex-1 rounded-full transition-colors duration-300 ${
                  idx <= step
                    ? 'bg-gradient-to-r from-sky-400 to-teal-300'
                    : 'bg-white/12'
                }`}
              />
            ))}
          </div>

          <div className="flex-1">
            {step === 1 && (
              <div>
                <h2 className="font-display text-2xl font-bold tracking-tight text-white">
                  1. What is your completed qualification?
                </h2>
                <p className="mt-1.5 text-sm text-slate-300">
                  We will match exams you are eligible to attempt right now or in your final year.
                </p>

                <fieldset className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <legend className="sr-only">Completed qualification</legend>
                  {QUALIFICATIONS.map((opt) => {
                    const selected = qualification === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setQualification(opt.id)}
                        aria-pressed={selected}
                        className={`flex cursor-pointer flex-col items-start rounded-xl border p-4 text-left transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-400 ${
                          selected
                            ? 'border-sky-300/65 bg-sky-400/14 shadow-[inset_0_1px_0_rgba(255,255,255,0.16)]'
                            : 'border-white/12 bg-white/[0.04] hover:border-sky-300/35 hover:bg-white/[0.07]'
                        }`}
                      >
                        <div className="flex w-full items-center justify-between gap-2">
                          <span
                            className={`text-sm font-semibold ${
                              selected ? 'text-sky-100' : 'text-slate-100'
                            }`}
                          >
                            {opt.label}
                          </span>
                          {selected && (
                            <Check
                              className="h-4 w-4 shrink-0 text-sky-300"
                              aria-hidden="true"
                            />
                          )}
                        </div>
                        <span className="mt-1 text-xs leading-relaxed text-slate-300/90">
                          {opt.description}
                        </span>
                      </button>
                    );
                  })}
                </fieldset>
              </div>
            )}

            {step === 2 && (
              <div>
                <h2 className="font-display text-2xl font-bold tracking-tight text-white">
                  2. Do you have any skills right now?
                </h2>
                <p className="mt-1.5 text-sm text-slate-300">
                  Select subjects or technical skills you are comfortable with so we can highlight what to learn next.
                </p>

                <div className="mt-5 flex flex-wrap gap-2">
                  {SKILL_CATALOG.map((skill) => {
                    const active = skills.includes(skill.id);
                    return (
                      <button
                        key={skill.id}
                        type="button"
                        onClick={() => toggleSkill(skill.id)}
                        aria-pressed={active}
                        className={`inline-flex min-h-[38px] cursor-pointer items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-400 whitespace-nowrap shrink-0 sm:text-sm ${
                          active
                            ? 'border-sky-300 bg-sky-400 font-semibold text-slate-950'
                            : 'border-white/14 bg-white/[0.05] text-slate-200 hover:border-sky-300/45 hover:bg-white/[0.09]'
                        }`}
                      >
                        {active && <Check className="h-3.5 w-3.5" aria-hidden="true" />}
                        <span>{skill.name}</span>
                      </button>
                    );
                  })}
                </div>

                {/* Custom skill input */}
                <div className="mt-6 flex flex-col gap-2 sm:flex-row">
                  <label htmlFor="custom-skill" className="sr-only">
                    Add another skill
                  </label>
                  <input
                    id="custom-skill"
                    type="text"
                    value={customSkillInput}
                    onChange={(e) => setCustomSkillInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        handleAddCustomSkill();
                      }
                    }}
                    placeholder="Add another skill (e.g., Java, Excel, CAD)"
                    className="glass-input flex-1 rounded-lg px-3.5 py-2.5 text-sm placeholder:text-slate-400"
                  />
                  <button
                    type="button"
                    onClick={handleAddCustomSkill}
                    className="btn-glass cursor-pointer rounded-lg px-4 py-2.5 text-sm font-medium whitespace-nowrap shrink-0"
                  >
                    Add skill
                  </button>
                </div>

                <div className="mt-4 flex items-center justify-between text-xs text-slate-400">
                  <span className="tabular-nums">
                    {skills.length} skill{skills.length === 1 ? '' : 's'} selected
                  </span>
                  {skills.length > 0 && (
                    <button
                      type="button"
                      onClick={() => setSkills([])}
                      className="cursor-pointer font-medium text-sky-300 underline-offset-2 hover:text-sky-200 hover:underline"
                    >
                      Clear all (just starting out)
                    </button>
                  )}
                </div>
              </div>
            )}

            {step === 3 && (
              <div>
                <h2 className="font-display text-2xl font-bold tracking-tight text-white">
                  3. Interested in a particular job or exam?
                </h2>
                <p className="mt-1.5 text-sm text-slate-300">
                  Enter an exam or career role below — or leave it blank to view the nearest upcoming exams you can attempt.
                </p>

                <div className="mt-5">
                  <label
                    htmlFor="interest-input"
                    className="mb-1.5 block text-xs font-medium text-slate-300"
                  >
                    Target exam, degree, or job role (optional)
                  </label>
                  <div className="relative">
                    <Search
                      className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400"
                      aria-hidden="true"
                    />
                    <input
                      id="interest-input"
                      type="text"
                      value={interestQuery}
                      onChange={(e) => setInterestQuery(e.target.value)}
                      placeholder="e.g., GATE CS, UPSC, Data Scientist, JEE Main, ISRO"
                      className="glass-input w-full rounded-lg py-2.5 pr-4 pl-10 text-sm placeholder:text-slate-400"
                    />
                  </div>
                </div>

                <div className="mt-4">
                  <p className="mb-2 text-xs font-medium text-slate-400">
                    Popular choices
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {POPULAR_SEARCH_SUGGESTIONS.map((term) => {
                      const active =
                        interestQuery.trim().toLowerCase() === term.toLowerCase();
                      return (
                        <button
                          key={term}
                          type="button"
                          onClick={() => setInterestQuery(active ? '' : term)}
                          className={`cursor-pointer rounded-md border px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                            active
                              ? 'border-sky-300/60 bg-sky-400/20 text-sky-100'
                              : 'border-white/12 bg-white/[0.04] text-slate-300 hover:border-sky-300/40 hover:text-white'
                          }`}
                        >
                          {term}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="mt-6">
                  <label
                    htmlFor="preferred-city"
                    className="mb-1.5 block text-xs font-medium text-slate-300"
                  >
                    Preferred city for nearby exam centers
                  </label>
                  <div className="relative">
                    <select
                      id="preferred-city"
                      value={preferredCity}
                      onChange={(e) => setPreferredCity(e.target.value)}
                      className="glass-input w-full appearance-none rounded-lg py-2.5 pr-9 pl-3.5 text-sm"
                    >
                      {EXAM_CITIES.map((city) => (
                        <option key={city} value={city}>
                          {city}
                        </option>
                      ))}
                    </select>
                    <ChevronDown
                      className="pointer-events-none absolute top-1/2 right-3 h-4 w-4 -translate-y-1/2 text-slate-400"
                      aria-hidden="true"
                    />
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => handleFinish('')}
                  className="btn-glass mt-6 flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl px-4 py-3 text-sm font-medium text-sky-100"
                >
                  <Compass className="h-4 w-4 text-sky-300" aria-hidden="true" />
                  <span>Just exploring — show nearest exams</span>
                </button>
              </div>
            )}
          </div>

          {/* Step navigation footer */}
          <div className="mt-8 flex items-center justify-between gap-4 border-t border-white/10 pt-6">
            {step > 1 ? (
              <button
                type="button"
                onClick={() => setStep((s) => (s === 3 ? 2 : 1))}
                className="btn-glass inline-flex cursor-pointer items-center gap-1.5 rounded-lg px-3.5 py-2 text-sm font-medium whitespace-nowrap shrink-0"
              >
                <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                <span>Back</span>
              </button>
            ) : (
              <span className="text-xs text-slate-400">Takes under 30 seconds</span>
            )}

            {step < 3 ? (
              <button
                type="button"
                onClick={() => setStep((s) => (s === 1 ? 2 : 3))}
                className="btn-horizon inline-flex cursor-pointer items-center gap-2 rounded-lg px-6 py-2.5 text-sm whitespace-nowrap shrink-0"
              >
                <span>Continue</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>
            ) : (
              <button
                type="button"
                onClick={() => handleFinish()}
                className="btn-horizon inline-flex cursor-pointer items-center gap-2 rounded-lg px-6 py-2.5 text-sm whitespace-nowrap shrink-0"
              >
                <span>Find My Exams</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>
            )}
          </div>
        </section>
      </main>
    </div>
  );
}
