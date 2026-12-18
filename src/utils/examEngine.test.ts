import test from 'node:test';
import assert from 'node:assert/strict';
import { EXAMS } from '../data/exams';
import { SKILL_CATALOG } from '../data/skills';
import {
  buildSkillRoadmap,
  calculateStudyProgress,
  daysBetween,
  evaluateExamMatch,
  filterAndSortExams,
  formatCountdown,
  getApplicationStatus,
} from './examEngine';

const REF_DATE = new Date('2026-12-18T12:00:00Z');

test('daysBetween computes exact day deltas relative to reference date', () => {
  assert.equal(daysBetween(REF_DATE, '2026-12-18'), 0);
  assert.equal(daysBetween(REF_DATE, '2026-12-28'), 10);
  assert.equal(daysBetween(REF_DATE, '2026-12-10'), -8);
});

test('getApplicationStatus maps remaining deadline days accurately', () => {
  assert.equal(getApplicationStatus(-1), 'Closed');
  assert.equal(getApplicationStatus(5), 'Closing Soon');
  assert.equal(getApplicationStatus(30), 'Open');
  assert.equal(getApplicationStatus(90), 'Upcoming');
});

test('formatCountdown formats future and past day values cleanly', () => {
  assert.equal(formatCountdown(-2), 'Passed');
  assert.equal(formatCountdown(0), 'Today');
  assert.equal(formatCountdown(1), 'Tomorrow');
  assert.equal(formatCountdown(12), 'In 12 days');
  assert.equal(formatCountdown(45), 'In 1 mo 15d');
});

test('evaluateExamMatch separates eligible vs ineligible exams and computes skill gaps', () => {
  const gateCs = EXAMS.find((e) => e.id === 'gate-cs')!;
  const btechMatch = evaluateExamMatch(
    gateCs,
    'btech',
    ['data-structures', 'python'],
    'M.Tech software',
    REF_DATE,
  );
  assert.equal(btechMatch.isEligible, true);
  assert.deepEqual(btechMatch.matchedSkills, ['data-structures']);
  assert.ok(btechMatch.missingSkills.includes('operating-systems'));
  assert.equal(btechMatch.matchesInterest, true);

  const twelfthMatch = evaluateExamMatch(gateCs, '12th-science', [], '', REF_DATE);
  assert.equal(twelfthMatch.isEligible, false);
});

test('filterAndSortExams filters by qualification, category, city, and sorts by nearest date', () => {
  const results = filterAndSortExams({
    exams: EXAMS,
    qualification: 'btech',
    userSkills: ['python', 'data-structures'],
    interestQuery: '',
    searchQuery: '',
    category: 'All',
    city: 'Hyderabad',
    eligibleOnly: true,
    sortBy: 'nearest',
    referenceDate: REF_DATE,
  });

  assert.ok(results.length >= 5);
  assert.ok(results.every((r) => r.isEligible));
  assert.ok(results.every((r) => r.exam.cities.includes('Hyderabad')));
  for (let i = 1; i < results.length; i++) {
    assert.ok(results[i].daysUntilExam >= results[i - 1].daysUntilExam);
  }
});

test('filterAndSortExams matches multi-word search queries across names and roles', () => {
  const results = filterAndSortExams({
    exams: EXAMS,
    qualification: 'btech',
    userSkills: [],
    interestQuery: '',
    searchQuery: 'ISRO Scientist',
    category: 'All',
    city: 'All Cities / Online',
    eligibleOnly: false,
    sortBy: 'match',
    referenceDate: REF_DATE,
  });

  assert.equal(results.length, 1);
  assert.equal(results[0].exam.id, 'isro-scientist');
});

test('calculateStudyProgress counts only valid checked IDs', () => {
  const progress = calculateStudyProgress(
    4,
    ['a', 'b', 'stale-id'],
    ['a', 'b', 'c', 'd'],
  );
  assert.deepEqual(progress, { completed: 2, total: 4, percent: 50 });
});

test('buildSkillRoadmap prioritizes missing high-demand skills first', () => {
  const roadmap = buildSkillRoadmap(
    EXAMS,
    SKILL_CATALOG,
    ['quantitative-aptitude'],
    {},
    'btech',
  );
  assert.ok(roadmap.length > 0);
  const quant = roadmap.find((item) => item.skill.id === 'quantitative-aptitude');
  assert.equal(quant?.status, 'learned');
  assert.notEqual(roadmap[0].status, 'learned');
});
