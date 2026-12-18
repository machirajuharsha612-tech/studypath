import type {
  ApplicationStatus,
  ExamCategory,
  ExamItem,
  ExamMatchResult,
  QualificationId,
  SkillLearningStatus,
  SkillResource,
} from '../types';

export type SortOption = 'match' | 'nearest' | 'deadline' | 'difficulty';

const DIFFICULTY_RANK: Record<ExamItem['difficulty'], number> = {
  Moderate: 1,
  High: 2,
  'Very High': 3,
};

/**
 * Returns whole calendar days from referenceDate to isoDate (positive = future).
 */
export function daysBetween(referenceDate: Date, isoDate: string): number {
  const refUtc = Date.UTC(
    referenceDate.getFullYear(),
    referenceDate.getMonth(),
    referenceDate.getDate(),
  );
  const [y, m, d] = isoDate.split('-').map(Number);
  if (!y || !m || !d) return 9999;
  const targetUtc = Date.UTC(y, m - 1, d);
  return Math.round((targetUtc - refUtc) / (1000 * 60 * 60 * 24));
}

export function getApplicationStatus(daysUntilDeadline: number): ApplicationStatus {
  if (daysUntilDeadline < 0) return 'Closed';
  if (daysUntilDeadline <= 14) return 'Closing Soon';
  if (daysUntilDeadline <= 60) return 'Open';
  return 'Upcoming';
}

export function evaluateExamMatch(
  exam: ExamItem,
  qualification: QualificationId | null,
  userSkills: string[],
  interestQuery: string,
  referenceDate: Date = new Date(),
): ExamMatchResult {
  const isEligible = qualification
    ? exam.eligibleQualifications.includes(qualification)
    : true;

  const userSkillSet = new Set(userSkills.map((s) => s.toLowerCase().trim()));
  const matchedSkills: string[] = [];
  const missingSkills: string[] = [];

  for (const skillId of exam.requiredSkills) {
    if (userSkillSet.has(skillId.toLowerCase())) {
      matchedSkills.push(skillId);
    } else {
      missingSkills.push(skillId);
    }
  }

  const normalizedQuery = interestQuery.trim().toLowerCase();
  const searchableText = [
    exam.name,
    exam.shortName,
    exam.category,
    exam.conductingBody,
    exam.summary,
    ...exam.targetRoles,
    ...exam.topicsToLearn,
    ...exam.requiredSkills,
  ]
    .join(' ')
    .toLowerCase();

  const matchesInterest =
    normalizedQuery.length > 0 &&
    normalizedQuery
      .split(/\s+/)
      .filter((t) => t.length > 1)
      .some((token) => searchableText.includes(token));

  const skillRatio =
    exam.requiredSkills.length > 0
      ? matchedSkills.length / exam.requiredSkills.length
      : 0;

  const daysUntilExam = daysBetween(referenceDate, exam.examDate);
  const daysUntilDeadline = daysBetween(referenceDate, exam.applicationDeadline);
  const applicationStatus = getApplicationStatus(daysUntilDeadline);

  // Deterministic ranking score (0–100) for sorting relevance
  let score = 0;
  if (isEligible) score += 45;
  score += Math.round(skillRatio * 30);
  if (matchesInterest) score += 20;
  if (daysUntilExam >= 0 && daysUntilExam <= 120) score += 5;
  if (score > 100) score = 100;

  return {
    exam,
    isEligible,
    matchedSkills,
    missingSkills,
    matchScore: score,
    daysUntilExam,
    daysUntilDeadline,
    applicationStatus,
    matchesInterest,
  };
}

export interface FilterExamsParams {
  exams: ExamItem[];
  qualification: QualificationId | null;
  userSkills: string[];
  interestQuery: string;
  searchQuery: string;
  category: ExamCategory | 'All';
  city: string;
  eligibleOnly: boolean;
  sortBy: SortOption;
  referenceDate?: Date;
}

export function filterAndSortExams({
  exams,
  qualification,
  userSkills,
  interestQuery,
  searchQuery,
  category,
  city,
  eligibleOnly,
  sortBy,
  referenceDate = new Date(),
}: FilterExamsParams): ExamMatchResult[] {
  const query = searchQuery.trim().toLowerCase();

  const evaluated = exams
    .map((exam) =>
      evaluateExamMatch(exam, qualification, userSkills, interestQuery, referenceDate),
    )
    .filter((result) => {
      if (eligibleOnly && !result.isEligible) return false;
      if (category !== 'All' && result.exam.category !== category) return false;
      if (
        city &&
        city !== 'All Cities / Online' &&
        !result.exam.cities.includes(city)
      ) {
        return false;
      }
      if (query.length > 0) {
        const haystack = [
          result.exam.name,
          result.exam.shortName,
          result.exam.category,
          result.exam.conductingBody,
          result.exam.summary,
          ...result.exam.targetRoles,
          ...result.exam.topicsToLearn,
          ...result.exam.requiredSkills,
          ...result.exam.cities,
        ]
          .join(' ')
          .toLowerCase();
        const terms = query.split(/\s+/).filter(Boolean);
        if (!terms.every((t) => haystack.includes(t))) return false;
      }
      return true;
    });

  return evaluated.sort((a, b) => {
    if (sortBy === 'nearest') {
      const aDays = a.daysUntilExam >= 0 ? a.daysUntilExam : 99999;
      const bDays = b.daysUntilExam >= 0 ? b.daysUntilExam : 99999;
      return aDays - bDays;
    }
    if (sortBy === 'deadline') {
      const aDead = a.daysUntilDeadline >= 0 ? a.daysUntilDeadline : 99999;
      const bDead = b.daysUntilDeadline >= 0 ? b.daysUntilDeadline : 99999;
      return aDead - bDead;
    }
    if (sortBy === 'difficulty') {
      return DIFFICULTY_RANK[a.exam.difficulty] - DIFFICULTY_RANK[b.exam.difficulty];
    }
    // Default: best match, then soonest upcoming exam
    if (b.matchScore !== a.matchScore) return b.matchScore - a.matchScore;
    return a.daysUntilExam - b.daysUntilExam;
  });
}

export function formatCountdown(days: number): string {
  if (days < 0) return 'Passed';
  if (days === 0) return 'Today';
  if (days === 1) return 'Tomorrow';
  if (days < 30) return `In ${days} days`;
  const months = Math.floor(days / 30);
  const remDays = days % 30;
  if (remDays === 0) return `In ${months} mo`;
  return `In ${months} mo ${remDays}d`;
}

export function calculateStudyProgress(
  totalItems: number,
  completedIds: string[],
  validIds: string[],
): { completed: number; total: number; percent: number } {
  const validSet = new Set(validIds);
  const completed = completedIds.filter((id) => validSet.has(id)).length;
  const total = Math.max(totalItems, validIds.length);
  const percent = total > 0 ? Math.round((completed / total) * 100) : 0;
  return { completed, total, percent };
}

export interface PrioritizedSkill {
  skill: SkillResource;
  examsNeedingIt: ExamItem[];
  status: SkillLearningStatus;
}

export function buildSkillRoadmap(
  exams: ExamItem[],
  skillsCatalog: SkillResource[],
  userSkills: string[],
  skillProgress: Record<string, SkillLearningStatus>,
  qualification: QualificationId | null,
): PrioritizedSkill[] {
  const relevantExams = qualification
    ? exams.filter((e) => e.eligibleQualifications.includes(qualification))
    : exams;

  const userSkillSet = new Set(userSkills);

  return skillsCatalog
    .map((skill) => {
      const examsNeedingIt = relevantExams.filter((e) =>
        e.requiredSkills.includes(skill.id),
      );
      const explicitStatus = skillProgress[skill.id];
      const status: SkillLearningStatus =
        explicitStatus ?? (userSkillSet.has(skill.id) ? 'learned' : 'not_started');
      return { skill, examsNeedingIt, status };
    })
    .filter((entry) => entry.examsNeedingIt.length > 0)
    .sort((a, b) => {
      // Missing skills first, then highest number of exams needing the skill
      const aDone = a.status === 'learned' ? 1 : 0;
      const bDone = b.status === 'learned' ? 1 : 0;
      if (aDone !== bDone) return aDone - bDone;
      return b.examsNeedingIt.length - a.examsNeedingIt.length;
    });
}
