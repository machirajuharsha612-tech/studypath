import type { ReminderItem, StudentProject } from '../types';

export function formatTimer(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const hrs = Math.floor(safe / 3600);
  const mins = Math.floor((safe % 3600) / 60);
  const secs = safe % 60;
  const pad = (n: number) => String(n).padStart(2, '0');
  if (hrs > 0) return `${pad(hrs)}:${pad(mins)}:${pad(secs)}`;
  return `${pad(mins)}:${pad(secs)}`;
}

export function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 B';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function normalizeUrl(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return '';
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  return `https://${trimmed}`;
}

export function buildProjectMarkdownExport(project: StudentProject): string {
  const lines: string[] = [
    `# ${project.title}`,
    '',
    `- **Category:** ${project.category || 'General'}`,
    `- **Status:** ${project.status}`,
    `- **Last updated:** ${project.updatedAt}`,
    '',
  ];

  if (project.description.trim()) {
    lines.push('## Overview', '', project.description.trim(), '');
  }

  if (project.notes.trim()) {
    lines.push('## Notes', '', project.notes.trim(), '');
  }

  lines.push('## Saved Links', '');
  if (project.links.length === 0) {
    lines.push('_No links saved yet._', '');
  } else {
    for (const link of project.links) {
      lines.push(`- [${link.title}](${link.url})`);
    }
    lines.push('');
  }

  lines.push('## Attached Files', '');
  if (project.files.length === 0) {
    lines.push('_No files attached yet._', '');
  } else {
    for (const file of project.files) {
      lines.push(`- ${file.name} (${formatBytes(file.size)})`);
    }
    lines.push('');
  }

  return lines.join('\n');
}

export function sortReminders(reminders: ReminderItem[]): ReminderItem[] {
  return [...reminders].sort((a, b) => {
    if (a.done !== b.done) return a.done ? 1 : -1;
    return a.createdAt.localeCompare(b.createdAt);
  });
}

export function slugifyFilename(name: string): string {
  const cleaned = name
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return cleaned || 'project-notes';
}
