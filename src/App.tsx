import { useEffect, useMemo, useState } from 'react';
import { Bookmark } from 'lucide-react';
import { EXAMS } from './data/exams';
import { QUALIFICATIONS, SKILL_CATALOG } from './data/skills';
import { ClockAssistant } from './components/ClockAssistant';
import { DiscoverView } from './components/DiscoverView';
import { ExamDetailView } from './components/ExamDetailView';
import { ExamListCard } from './components/ExamListCard';
import { MaterialsView } from './components/MaterialsView';
import { NearestExamsView } from './components/NearestExamsView';
import { OnboardingWizard } from './components/OnboardingWizard';
import { ProjectsView } from './components/ProjectsView';
import { ReminderBar } from './components/ReminderBar';
import { Sidebar } from './components/Sidebar';
import { SkillRoadmapView } from './components/SkillRoadmapView';
import { StudyRoomView } from './components/StudyRoomView';
import type {
  ActiveView,
  ExamCategory,
  ReminderItem,
  SkillLearningStatus,
  StudentProject,
  StudyTask,
  UserProfile,
} from './types';
import {
  buildSkillRoadmap,
  evaluateExamMatch,
  filterAndSortExams,
  type SortOption,
} from './utils/examEngine';
import { deleteFileBlob } from './utils/fileStore';

const STORAGE_KEYS = {
  profile: 'exampath.profile.v1',
  saved: 'exampath.saved.v1',
  checkedMaterials: 'exampath.checkedMaterials.v1',
  skillProgress: 'exampath.skillProgress.v1',
  studyTasks: 'exampath.studyTasks.v1',
  activeTaskId: 'exampath.activeTaskId.v1',
  focusStats: 'exampath.focusStats.v1',
  projects: 'exampath.projects.v1',
  reminders: 'exampath.reminders.v1',
};

const DEFAULT_PROFILE: UserProfile = {
  qualification: 'btech',
  skills: [],
  interestQuery: '',
  preferredCity: 'All Cities / Online',
  onboardingComplete: false,
};

interface FocusStats {
  completedSessions: number;
  focusedMinutes: number;
}

const DEFAULT_FOCUS_STATS: FocusStats = {
  completedSessions: 0,
  focusedMinutes: 0,
};

const STARTER_TASKS: StudyTask[] = [
  {
    id: 'task-1',
    title: 'Revise Data Structures & Time Complexity notes',
    done: false,
    tag: 'GATE CS',
    createdAt: '2026-12-18',
  },
  {
    id: 'task-2',
    title: 'Solve 20 quantitative aptitude practice questions',
    done: false,
    tag: 'Aptitude',
    createdAt: '2026-12-18',
  },
];

const STARTER_TEMPLATE_CONTENT = `# Weekly Exam & Project Study Plan

## Core Focus
- Morning Block (50 min): Core theory & concept notes
- Practice Block (50 min): Previous year questions
- Evening Review (25 min): Error log & quick recall

## Key Milestones
- [ ] Complete syllabus checklist for target exam
- [ ] Upload class PDF notes & reference slides
- [ ] Save official syllabus and video playlist links
- [ ] Run at least one full timed mock test this week
`;

const STARTER_PROJECTS: StudentProject[] = [
  {
    id: 'proj-starter-gate',
    title: 'GATE CS Preparation Hub',
    description:
      'Central workspace for syllabus checklists, lecture playlists, and downloadable revision templates.',
    category: 'Academic / Exam',
    status: 'In Progress',
    notes:
      'Focus first on high-weightage subjects: Algorithms, Operating Systems, DBMS, and Computer Networks. Review mistakes every Sunday.',
    links: [
      {
        id: 'lnk-nptel',
        title: 'NPTEL Computer Science Courses',
        url: 'https://nptel.ac.in/courses',
      },
      {
        id: 'lnk-gate-official',
        title: 'GATE Official Information Portal',
        url: 'https://gate2025.iitr.ac.in/',
      },
    ],
    files: [
      {
        id: 'file-starter-plan',
        name: 'weekly-study-plan-template.md',
        size: STARTER_TEMPLATE_CONTENT.length,
        type: 'text/markdown;charset=utf-8',
        uploadedAt: '2026-12-18',
        inlineContent: STARTER_TEMPLATE_CONTENT,
      },
    ],
    updatedAt: '2026-12-18',
  },
];

const STARTER_REMINDERS: ReminderItem[] = [
  {
    id: 'rem-1',
    text: 'Check application deadline for your top target exam',
    dueLabel: 'This week',
    done: false,
    createdAt: '2026-12-18',
  },
  {
    id: 'rem-2',
    text: 'Spend 25 minutes in Study Room revising core topics',
    dueLabel: 'Today 7 PM',
    done: false,
    createdAt: '2026-12-18',
  },
];

function readJson<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export default function App() {
  const [profile, setProfile] = useState<UserProfile>(() => {
    const saved = readJson<UserProfile>(STORAGE_KEYS.profile, DEFAULT_PROFILE);
    const params = new URLSearchParams(window.location.search);
    if (params.get('autostart') === '1') {
      return { ...saved, onboardingComplete: true };
    }
    return saved;
  });

  const [showOnboarding, setShowOnboarding] = useState<boolean>(
    () => !profile.onboardingComplete,
  );
  const [activeView, setActiveView] = useState<ActiveView>('discover');
  const [previousView, setPreviousView] = useState<ActiveView>('discover');
  const [selectedExamId, setSelectedExamId] = useState<string>(EXAMS[0].id);

  // Filters
  const [searchQuery, setSearchQuery] = useState<string>(profile.interestQuery);
  const [category, setCategory] = useState<ExamCategory | 'All'>('All');
  const [city, setCity] = useState<string>(profile.preferredCity);
  const [eligibleOnly, setEligibleOnly] = useState<boolean>(true);
  const [sortBy, setSortBy] = useState<SortOption>('match');

  // Persisted student state
  const [savedIds, setSavedIds] = useState<string[]>(() =>
    readJson<string[]>(STORAGE_KEYS.saved, []),
  );
  const [checkedMaterialIds, setCheckedMaterialIds] = useState<string[]>(() =>
    readJson<string[]>(STORAGE_KEYS.checkedMaterials, []),
  );
  const [skillProgress, setSkillProgress] = useState<Record<string, SkillLearningStatus>>(() =>
    readJson<Record<string, SkillLearningStatus>>(STORAGE_KEYS.skillProgress, {}),
  );

  // Study Room state
  const [studyTasks, setStudyTasks] = useState<StudyTask[]>(() =>
    readJson<StudyTask[]>(STORAGE_KEYS.studyTasks, STARTER_TASKS),
  );
  const [activeTaskId, setActiveTaskId] = useState<string | null>(() =>
    readJson<string | null>(STORAGE_KEYS.activeTaskId, 'task-1'),
  );
  const [focusStats, setFocusStats] = useState<FocusStats>(() =>
    readJson<FocusStats>(STORAGE_KEYS.focusStats, DEFAULT_FOCUS_STATS),
  );

  // Projects state
  const [projects, setProjects] = useState<StudentProject[]>(() =>
    readJson<StudentProject[]>(STORAGE_KEYS.projects, STARTER_PROJECTS),
  );

  // Reminders state
  const [reminders, setReminders] = useState<ReminderItem[]>(() =>
    readJson<ReminderItem[]>(STORAGE_KEYS.reminders, STARTER_REMINDERS),
  );

  // Persist changes to localStorage
  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEYS.profile, JSON.stringify(profile));
    } catch {
      // Ignore storage quota errors
    }
  }, [profile]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEYS.saved, JSON.stringify(savedIds));
    } catch {
      // Ignore
    }
  }, [savedIds]);

  useEffect(() => {
    try {
      window.localStorage.setItem(
        STORAGE_KEYS.checkedMaterials,
        JSON.stringify(checkedMaterialIds),
      );
    } catch {
      // Ignore
    }
  }, [checkedMaterialIds]);

  useEffect(() => {
    try {
      window.localStorage.setItem(
        STORAGE_KEYS.skillProgress,
        JSON.stringify(skillProgress),
      );
    } catch {
      // Ignore
    }
  }, [skillProgress]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEYS.studyTasks, JSON.stringify(studyTasks));
    } catch {
      // Ignore
    }
  }, [studyTasks]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEYS.activeTaskId, JSON.stringify(activeTaskId));
    } catch {
      // Ignore
    }
  }, [activeTaskId]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEYS.focusStats, JSON.stringify(focusStats));
    } catch {
      // Ignore
    }
  }, [focusStats]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEYS.projects, JSON.stringify(projects));
    } catch {
      // Ignore
    }
  }, [projects]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEYS.reminders, JSON.stringify(reminders));
    } catch {
      // Ignore
    }
  }, [reminders]);

  const qualificationOption =
    QUALIFICATIONS.find((q) => q.id === profile.qualification) ?? QUALIFICATIONS[4];

  const allEvaluated = useMemo(
    () =>
      EXAMS.map((exam) =>
        evaluateExamMatch(exam, profile.qualification, profile.skills, profile.interestQuery),
      ),
    [profile.qualification, profile.skills, profile.interestQuery],
  );

  const discoverResults = useMemo(
    () =>
      filterAndSortExams({
        exams: EXAMS,
        qualification: profile.qualification,
        userSkills: profile.skills,
        interestQuery: profile.interestQuery,
        searchQuery,
        category,
        city,
        eligibleOnly,
        sortBy,
      }),
    [profile.qualification, profile.skills, profile.interestQuery, searchQuery, category, city, eligibleOnly, sortBy],
  );

  const nearestResults = useMemo(
    () =>
      filterAndSortExams({
        exams: EXAMS,
        qualification: profile.qualification,
        userSkills: profile.skills,
        interestQuery: '',
        searchQuery: '',
        category: 'All',
        city,
        eligibleOnly,
        sortBy: 'nearest',
      }),
    [profile.qualification, profile.skills, city, eligibleOnly],
  );

  const savedResults = useMemo(
    () => allEvaluated.filter((r) => savedIds.includes(r.exam.id)),
    [allEvaluated, savedIds],
  );

  const skillRoadmap = useMemo(
    () =>
      buildSkillRoadmap(
        EXAMS,
        SKILL_CATALOG,
        profile.skills,
        skillProgress,
        profile.qualification,
      ),
    [profile.skills, skillProgress, profile.qualification],
  );

  const selectedResult =
    allEvaluated.find((r) => r.exam.id === selectedExamId) ?? allEvaluated[0];

  const eligibleCount = allEvaluated.filter((r) => r.isEligible).length;
  const openCount = allEvaluated.filter(
    (r) => r.isEligible && (r.applicationStatus === 'Open' || r.applicationStatus === 'Closing Soon'),
  ).length;
  const upcomingEligibleDays = allEvaluated
    .filter((r) => r.isEligible && r.daysUntilExam >= 0)
    .map((r) => r.daysUntilExam)
    .sort((a, b) => a - b);
  const nextExamDays = upcomingEligibleDays.length > 0 ? upcomingEligibleDays[0] : null;
  const pendingReminderCount = reminders.filter((r) => !r.done).length;

  const handleCompleteOnboarding = (nextProfile: UserProfile) => {
    setProfile(nextProfile);
    setSearchQuery(nextProfile.interestQuery);
    setCity(nextProfile.preferredCity);
    setEligibleOnly(true);
    setCategory('All');
    setSortBy(nextProfile.interestQuery ? 'match' : 'nearest');
    setShowOnboarding(false);

    if (nextProfile.interestQuery.trim()) {
      const exact = filterAndSortExams({
        exams: EXAMS,
        qualification: nextProfile.qualification,
        userSkills: nextProfile.skills,
        interestQuery: nextProfile.interestQuery,
        searchQuery: nextProfile.interestQuery,
        category: 'All',
        city: 'All Cities / Online',
        eligibleOnly: false,
        sortBy: 'match',
      });
      if (exact.length === 1) {
        setSelectedExamId(exact[0].exam.id);
        setPreviousView('discover');
        setActiveView('detail');
        window.scrollTo({ top: 0, behavior: 'smooth' });
        return;
      }
    }

    setActiveView('discover');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleToggleSave = (examId: string) => {
    setSavedIds((prev) =>
      prev.includes(examId) ? prev.filter((id) => id !== examId) : [...prev, examId],
    );
  };

  const handleOpenDetail = (examId: string) => {
    if (activeView !== 'detail' && activeView !== 'materials') {
      setPreviousView(activeView);
    }
    setSelectedExamId(examId);
    setActiveView('detail');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleGetMaterial = (examId: string) => {
    setSelectedExamId(examId);
    setActiveView('materials');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleToggleCheckedMaterial = (itemId: string) => {
    setCheckedMaterialIds((prev) =>
      prev.includes(itemId) ? prev.filter((id) => id !== itemId) : [...prev, itemId],
    );
  };

  const handleSkillStatusChange = (skillId: string, status: SkillLearningStatus) => {
    setSkillProgress((prev) => ({ ...prev, [skillId]: status }));
    if (status === 'learned' && !profile.skills.includes(skillId)) {
      setProfile((p) => ({ ...p, skills: [...p.skills, skillId] }));
    } else if (status !== 'learned' && profile.skills.includes(skillId)) {
      setProfile((p) => ({ ...p, skills: p.skills.filter((s) => s !== skillId) }));
    }
  };

  const handleResetFilters = () => {
    setSearchQuery('');
    setCategory('All');
    setCity('All Cities / Online');
    setEligibleOnly(false);
    setSortBy('nearest');
    setProfile((p) => ({ ...p, interestQuery: '' }));
  };

  // Study Room handlers
  const handleAddStudyTask = (title: string, tag: string) => {
    const task: StudyTask = {
      id: `task-${Date.now()}`,
      title,
      done: false,
      tag,
      createdAt: new Date().toISOString().slice(0, 10),
    };
    setStudyTasks((prev) => [task, ...prev]);
    if (!activeTaskId) setActiveTaskId(task.id);
  };

  const handleToggleStudyTask = (id: string) => {
    setStudyTasks((prev) =>
      prev.map((t) => (t.id === id ? { ...t, done: !t.done } : t)),
    );
  };

  const handleDeleteStudyTask = (id: string) => {
    setStudyTasks((prev) => prev.filter((t) => t.id !== id));
    if (activeTaskId === id) setActiveTaskId(null);
  };

  const handleSessionComplete = (minutes: number) => {
    setFocusStats((prev) => ({
      completedSessions: prev.completedSessions + 1,
      focusedMinutes: prev.focusedMinutes + minutes,
    }));
  };

  // Project handlers
  const handleCreateProject = (project: StudentProject) => {
    setProjects((prev) => [project, ...prev]);
  };

  const handleUpdateProject = (project: StudentProject) => {
    setProjects((prev) => prev.map((p) => (p.id === project.id ? project : p)));
  };

  const handleDeleteProject = (id: string) => {
    const target = projects.find((p) => p.id === id);
    if (target) {
      target.files.forEach((f) => {
        if (!f.inlineContent) {
          void deleteFileBlob(f.id).catch(() => {});
        }
      });
    }
    setProjects((prev) => prev.filter((p) => p.id !== id));
  };

  // Reminder handlers
  const handleAddReminder = (text: string, dueLabel: string) => {
    const reminder: ReminderItem = {
      id: `rem-${Date.now()}`,
      text,
      dueLabel,
      done: false,
      createdAt: new Date().toISOString(),
    };
    setReminders((prev) => [reminder, ...prev]);
  };

  const handleToggleReminder = (id: string) => {
    setReminders((prev) =>
      prev.map((r) => (r.id === id ? { ...r, done: !r.done } : r)),
    );
  };

  const handleDeleteReminder = (id: string) => {
    setReminders((prev) => prev.filter((r) => r.id !== id));
  };

  if (showOnboarding) {
    return (
      <>
        <OnboardingWizard
          initialProfile={profile}
          onComplete={handleCompleteOnboarding}
          onSkipToExplore={() => {
            setProfile((p) => ({ ...p, onboardingComplete: true }));
            setEligibleOnly(false);
            setSortBy('nearest');
            setShowOnboarding(false);
          }}
        />
        <ClockAssistant
          context={{
            activeView: 'onboarding',
            qualification: qualificationOption.shortLabel,
          }}
          onOpenStudyRoom={() => {
            setProfile((p) => ({ ...p, onboardingComplete: true }));
            setShowOnboarding(false);
            setActiveView('studyroom');
          }}
        />
      </>
    );
  }

  return (
    <div className="glass-horizon-bg flex min-h-screen flex-col overflow-x-clip text-slate-100 lg:flex-row">
      <Sidebar
        activeView={activeView}
        qualificationLabel={qualificationOption.shortLabel}
        savedCount={savedIds.length}
        projectCount={projects.length}
        pendingReminderCount={pendingReminderCount}
        onNavigate={(view) => {
          setActiveView(view);
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
        onEditProfile={() => setShowOnboarding(true)}
      />

      <div className="flex min-w-0 flex-1 flex-col">
        <ReminderBar
          reminders={reminders}
          onAdd={handleAddReminder}
          onToggle={handleToggleReminder}
          onDelete={handleDeleteReminder}
        />

        <main className="flex-1">
          {activeView === 'discover' && (
            <DiscoverView
              qualificationLabel={qualificationOption.shortLabel}
              userSkillCount={profile.skills.length}
              interestQuery={profile.interestQuery}
              searchQuery={searchQuery}
              category={category}
              city={city}
              eligibleOnly={eligibleOnly}
              sortBy={sortBy}
              results={discoverResults}
              eligibleCount={eligibleCount}
              openCount={openCount}
              nextExamDays={nextExamDays}
              savedIds={savedIds}
              onSearchChange={setSearchQuery}
              onCategoryChange={setCategory}
              onCityChange={setCity}
              onEligibleOnlyChange={setEligibleOnly}
              onSortChange={setSortBy}
              onToggleSave={handleToggleSave}
              onOpenDetail={handleOpenDetail}
              onClearInterest={() => {
                setProfile((p) => ({ ...p, interestQuery: '' }));
                setSearchQuery('');
              }}
              onResetFilters={handleResetFilters}
            />
          )}

          {activeView === 'nearest' && (
            <NearestExamsView
              results={nearestResults}
              city={city}
              eligibleOnly={eligibleOnly}
              onCityChange={setCity}
              onEligibleOnlyChange={setEligibleOnly}
              onOpenDetail={handleOpenDetail}
            />
          )}

          {activeView === 'skills' && (
            <SkillRoadmapView
              roadmap={skillRoadmap}
              qualificationLabel={qualificationOption.label}
              onStatusChange={handleSkillStatusChange}
              onOpenExam={handleOpenDetail}
            />
          )}

          {activeView === 'studyroom' && (
            <StudyRoomView
              tasks={studyTasks}
              activeTaskId={activeTaskId}
              completedSessions={focusStats.completedSessions}
              focusedMinutes={focusStats.focusedMinutes}
              onAddTask={handleAddStudyTask}
              onToggleTask={handleToggleStudyTask}
              onDeleteTask={handleDeleteStudyTask}
              onSetActiveTask={setActiveTaskId}
              onSessionComplete={handleSessionComplete}
            />
          )}

          {activeView === 'projects' && (
            <ProjectsView
              projects={projects}
              onCreateProject={handleCreateProject}
              onUpdateProject={handleUpdateProject}
              onDeleteProject={handleDeleteProject}
            />
          )}

          {activeView === 'saved' && (
            <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6 sm:py-8">
              <div className="border-b border-white/10 pb-6">
                <h1 className="font-display text-3xl font-bold tracking-tight text-white">
                  Saved exams
                </h1>
                <p className="mt-1.5 text-sm text-slate-300">
                  Your bookmarked exams stay saved in this browser for quick revision and material access.
                </p>
              </div>

              {savedResults.length === 0 ? (
                <div className="glass-panel mt-8 rounded-2xl p-10 text-center">
                  <Bookmark className="mx-auto h-8 w-8 text-sky-300/80" aria-hidden="true" />
                  <p className="mt-3 text-base font-semibold text-white">
                    No saved exams yet
                  </p>
                  <p className="mt-1 text-sm text-slate-300">
                    Click the bookmark icon on any exam to keep track of dates and study materials here.
                  </p>
                  <button
                    type="button"
                    onClick={() => setActiveView('discover')}
                    className="btn-horizon mt-5 cursor-pointer rounded-xl px-5 py-2 text-xs"
                  >
                    Browse exams
                  </button>
                </div>
              ) : (
                <div className="mt-6 space-y-4">
                  {savedResults.map((result) => (
                    <ExamListCard
                      key={result.exam.id}
                      result={result}
                      isSaved={true}
                      onToggleSave={handleToggleSave}
                      onOpenDetail={handleOpenDetail}
                    />
                  ))}
                </div>
              )}
            </div>
          )}

          {activeView === 'detail' && (
            <ExamDetailView
              result={selectedResult}
              preferredCity={city}
              isSaved={savedIds.includes(selectedResult.exam.id)}
              onToggleSave={handleToggleSave}
              onBack={() => setActiveView(previousView)}
              onGetMaterial={handleGetMaterial}
            />
          )}

          {activeView === 'materials' && (
            <MaterialsView
              result={selectedResult}
              checkedItemIds={checkedMaterialIds}
              onToggleCheckedItem={handleToggleCheckedMaterial}
              onBackToDetail={() => setActiveView('detail')}
            />
          )}
        </main>

        <footer className="mt-10 border-t border-white/10 bg-[#08101f]/60 pb-20 lg:pb-0">
          <div className="mx-auto flex max-w-6xl flex-col items-start justify-between gap-2 px-4 py-5 text-xs text-slate-400 sm:flex-row sm:items-center sm:px-6">
            <p>
              <span className="font-display font-semibold text-white">ExamPath</span>
              <span aria-hidden="true"> · </span>
              Student exam guide, study room &amp; project workspace
            </p>
            <p>
              Dates shown are indicative schedules — always verify exact dates on the official exam portal.
            </p>
          </div>
        </footer>
      </div>

      <ClockAssistant
        context={{
          activeView,
          qualification: qualificationOption.shortLabel,
          selectedExam:
            activeView === 'detail' || activeView === 'materials'
              ? selectedResult.exam.name
              : undefined,
        }}
        onOpenStudyRoom={() => {
          setActiveView('studyroom');
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
      />
    </div>
  );
}
