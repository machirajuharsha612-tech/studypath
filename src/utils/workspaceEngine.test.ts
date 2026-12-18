import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildProjectMarkdownExport,
  formatBytes,
  formatTimer,
  normalizeUrl,
  slugifyFilename,
  sortReminders,
} from './workspaceEngine';

test('formatTimer renders MM:SS and HH:MM:SS cleanly', () => {
  assert.equal(formatTimer(0), '00:00');
  assert.equal(formatTimer(1500), '25:00');
  assert.equal(formatTimer(3665), '01:01:05');
  assert.equal(formatTimer(-10), '00:00');
});

test('formatBytes formats byte sizes for project attachments', () => {
  assert.equal(formatBytes(0), '0 B');
  assert.equal(formatBytes(512), '512 B');
  assert.equal(formatBytes(2048), '2.0 KB');
  assert.equal(formatBytes(1024 * 1024 * 2.5), '2.50 MB');
});

test('normalizeUrl prepends https when protocol omitted', () => {
  assert.equal(normalizeUrl('github.com/user/repo'), 'https://github.com/user/repo');
  assert.equal(normalizeUrl('https://nptel.ac.in'), 'https://nptel.ac.in');
  assert.equal(normalizeUrl('   '), '');
});

test('buildProjectMarkdownExport includes title, links, notes, and files', () => {
  const md = buildProjectMarkdownExport({
    id: 'p1',
    title: 'Smart Campus Prototype',
    description: 'Hackathon project tracker',
    category: 'Hackathon',
    status: 'In Progress',
    notes: 'Remember to push slides before noon.',
    links: [{ id: 'l1', title: 'Repo', url: 'https://github.com/example/repo' }],
    files: [{ id: 'f1', name: 'pitch.pdf', size: 102400, type: 'application/pdf', uploadedAt: '2026-12-18' }],
    updatedAt: '2026-12-18',
  });
  assert.ok(md.includes('# Smart Campus Prototype'));
  assert.ok(md.includes('[Repo](https://github.com/example/repo)'));
  assert.ok(md.includes('pitch.pdf (100.0 KB)'));
  assert.ok(md.includes('Remember to push slides before noon.'));
});

test('sortReminders keeps active reminders above completed ones', () => {
  const sorted = sortReminders([
    { id: '1', text: 'Done item', dueLabel: '', done: true, createdAt: '2026-12-18T09:00:00Z' },
    { id: '2', text: 'Second active', dueLabel: 'Today', done: false, createdAt: '2026-12-18T11:00:00Z' },
    { id: '3', text: 'First active', dueLabel: '5 PM', done: false, createdAt: '2026-12-18T10:00:00Z' },
  ]);
  assert.deepEqual(
    sorted.map((r) => r.id),
    ['3', '2', '1'],
  );
});

test('slugifyFilename generates safe download names', () => {
  assert.equal(slugifyFilename('GATE Study Plan / 2027!'), 'gate-study-plan-2027');
  assert.equal(slugifyFilename('   '), 'project-notes');
});
