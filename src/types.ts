export type ExamCategory =
  | 'College Entrance'
  | 'M.Tech & PG'
  | 'Government'
  | 'PSU & Tech Jobs';

export type QualificationId =
  | '10th'
  | '12th-science'
  | '12th-other'
  | 'diploma'
  | 'btech'
  | 'bsc-bca'
  | 'ba-bcom-bba'
  | 'pg';

export type DifficultyLevel = 'Moderate' | 'High' | 'Very High';

export type ApplicationStatus = 'Open' | 'Closing Soon' | 'Upcoming' | 'Closed';

export type SkillLearningStatus = 'not_started' | 'learning' | 'learned';

export type ActiveView =
  | 'discover'
  | 'nearest'
  | 'skills'
  | 'studyroom'
  | 'projects'
  | 'saved'
  | 'detail'
  | 'materials';

export type WallpaperPreset = 'horizon' | 'rain' | 'ocean' | 'starlight';

export interface QualificationOption {
  id: QualificationId;
  label: string;
  shortLabel: string;
  description: string;
}

export interface MaterialBook {
  id: string;
  title: string;
  author: string;
  topic: string;
  priority: 'Core' | 'Practice' | 'Reference';
  note: string;
}

export interface TutorialLink {
  id: string;
  title: string;
  provider: string;
  topic: string;
  url: string;
  format: 'Video Course' | 'Written Guide' | 'Practice Bank' | 'Official Portal';
  isFree: boolean;
}

export interface StudyPhase {
  weekRange: string;
  focus: string;
  deliverable: string;
}

export interface ExamItem {
  id: string;
  name: string;
  shortName: string;
  conductingBody: string;
  category: ExamCategory;
  targetRoles: string[];
  summary: string;
  eligibleQualifications: QualificationId[];
  eligibilityDetails: string;
  ageLimit: string;
  requiredSkills: string[];
  topicsToLearn: string[];
  examDate: string; // ISO YYYY-MM-DD
  examDateDisplay: string;
  applicationDeadline: string; // ISO YYYY-MM-DD
  applicationWindowDisplay: string;
  resultDisplay: string;
  mode: 'Online (CBT)' | 'Offline (Pen & Paper)' | 'Hybrid (CBT + Interview)';
  duration: string;
  totalMarks: string;
  markingScheme: string;
  stages: string[];
  sections: string[];
  difficulty: DifficultyLevel;
  competitionNote: string;
  benefits: string[];
  compensationOrOutcome: string;
  cities: string[];
  officialUrl: string;
  previousPapersUrl: string;
  imageUrl?: string;
  materials: MaterialBook[];
  tutorials: TutorialLink[];
  studyPlan: StudyPhase[];
}

export interface SkillResource {
  id: string;
  name: string;
  domain: 'Core Engineering' | 'Software & Data' | 'Aptitude & Reasoning' | 'General Studies' | 'Science & Math';
  demandNote: string;
  estimatedWeeks: number;
  tutorialTitle: string;
  tutorialProvider: string;
  tutorialUrl: string;
}

export interface UserProfile {
  qualification: QualificationId;
  skills: string[];
  interestQuery: string;
  preferredCity: string;
  onboardingComplete: boolean;
}

export interface ExamMatchResult {
  exam: ExamItem;
  isEligible: boolean;
  matchedSkills: string[];
  missingSkills: string[];
  matchScore: number;
  daysUntilExam: number;
  daysUntilDeadline: number;
  applicationStatus: ApplicationStatus;
  matchesInterest: boolean;
}

export interface StudyTask {
  id: string;
  title: string;
  done: boolean;
  tag: string;
  createdAt: string;
}

export interface ProjectLink {
  id: string;
  title: string;
  url: string;
}

export interface ProjectFileMeta {
  id: string;
  name: string;
  size: number;
  type: string;
  uploadedAt: string;
  /** Inline content for starter/generated templates so downloads always work offline */
  inlineContent?: string;
}

export interface StudentProject {
  id: string;
  title: string;
  description: string;
  category: string;
  status: 'Planning' | 'In Progress' | 'Completed';
  notes: string;
  links: ProjectLink[];
  files: ProjectFileMeta[];
  updatedAt: string;
}

export interface ReminderItem {
  id: string;
  text: string;
  dueLabel: string;
  done: boolean;
  createdAt: string;
}

export interface ClockMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  timestamp: string;
  isError?: boolean;
  suggestedTimerMinutes?: number;
}

export interface ClockChatContext {
  activeView: string;
  qualification: string;
  selectedExam?: string;
  timerStatus?: string;
}
