import type { ClockChatContext, ClockMessage } from '../types';

export interface ClockPoint {
  x: number;
  y: number;
}

/** Clamp floating widget coordinates so it always stays inside the viewport. */
export function clampClockPosition(
  x: number,
  y: number,
  widgetWidth: number,
  widgetHeight: number,
  viewportWidth: number,
  viewportHeight: number,
  padding = 12,
): ClockPoint {
  const maxX = Math.max(padding, viewportWidth - widgetWidth - padding);
  const maxY = Math.max(padding, viewportHeight - widgetHeight - padding);
  return {
    x: Math.min(maxX, Math.max(padding, Math.round(x))),
    y: Math.min(maxY, Math.max(padding, Math.round(y))),
  };
}

/** Detect natural quick-timer commands inside user chat messages (e.g. "set a 15 min timer"). */
export function parseClockTimerCommand(text: string): number | null {
  const lower = text.toLowerCase();
  const mentionsTimer = /\b(timer|countdown|pomodoro|alarm|remind me in|focus for)\b/.test(lower);
  if (!mentionsTimer) return null;

  const hourMatch = lower.match(/(\d{1,2})\s*(?:hour|hours|hr|hrs|h)\b/);
  const minMatch = lower.match(/(\d{1,3})\s*(?:minute|minutes|min|mins|m)\b/);

  let minutes = 0;
  if (hourMatch) minutes += Number(hourMatch[1]) * 60;
  if (minMatch) minutes += Number(minMatch[1]);

  if (minutes >= 1 && minutes <= 180) {
    return minutes;
  }
  return null;
}

/** Build a sanitized request payload for /api/chat. */
export function buildChatPayload(
  history: ClockMessage[],
  message: string,
  context: ClockChatContext,
) {
  const trimmedHistory = history
    .filter((m) => !m.isError && m.text.trim().length > 0)
    .slice(-10)
    .map((m) => ({
      role: m.role,
      text: m.text.trim().slice(0, 1200),
    }));

  return {
    message: message.trim().slice(0, 2000),
    history: trimmedHistory,
    context,
  };
}

export type InlineToken =
  | { type: 'text'; value: string }
  | { type: 'bold'; value: string }
  | { type: 'code'; value: string };

/** Safely tokenize **bold** and `code` inline markdown for pure React JSX rendering. */
export function parseInlineTokens(line: string): InlineToken[] {
  const tokens: InlineToken[] = [];
  const pattern = /(\*\*[^*]+\*\*|`[^`]+`)/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null;

  while ((match = pattern.exec(line)) !== null) {
    if (match.index > lastIndex) {
      tokens.push({ type: 'text', value: line.slice(lastIndex, match.index) });
    }
    const raw = match[0];
    if (raw.startsWith('**') && raw.endsWith('**')) {
      tokens.push({ type: 'bold', value: raw.slice(2, -2) });
    } else if (raw.startsWith('`') && raw.endsWith('`')) {
      tokens.push({ type: 'code', value: raw.slice(1, -1) });
    }
    lastIndex = pattern.lastIndex;
  }

  if (lastIndex < line.length) {
    tokens.push({ type: 'text', value: line.slice(lastIndex) });
  }
  return tokens;
}
