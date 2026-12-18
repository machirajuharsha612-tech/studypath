import assert from 'node:assert/strict';
import test from 'node:test';
import {
  buildChatPayload,
  clampClockPosition,
  parseClockTimerCommand,
  parseInlineTokens,
} from './clockHelpers.ts';

test('clampClockPosition keeps floating clock safely inside viewport', () => {
  assert.deepEqual(clampClockPosition(-40, 2000, 64, 64, 1440, 900, 12), {
    x: 12,
    y: 824,
  });
  assert.deepEqual(clampClockPosition(1420, -10, 64, 64, 1440, 900, 12), {
    x: 1364,
    y: 12,
  });
});

test('parseClockTimerCommand detects valid minute and hour timer requests', () => {
  assert.equal(parseClockTimerCommand('Set a 15 min timer please'), 15);
  assert.equal(parseClockTimerCommand('Start a timer for 1 hour 20 minutes'), 80);
  assert.equal(parseClockTimerCommand('Focus for 25 minutes on OS'), 25);
  assert.equal(parseClockTimerCommand('Explain recursion'), null);
  assert.equal(parseClockTimerCommand('Set timer for 500 minutes'), null);
});

test('buildChatPayload filters out error messages and caps history length', () => {
  const history = [
    { id: '1', role: 'user' as const, text: 'Hi', timestamp: '10:00' },
    { id: '2', role: 'assistant' as const, text: 'Oops', timestamp: '10:00', isError: true },
    { id: '3', role: 'assistant' as const, text: 'Hello!', timestamp: '10:01' },
  ];
  const payload = buildChatPayload(history, '  How does this work?  ', {
    activeView: 'discover',
    qualification: 'B.Tech',
  });
  assert.equal(payload.message, 'How does this work?');
  assert.equal(payload.history.length, 2);
  assert.equal(payload.history[1].text, 'Hello!');
});

test('parseInlineTokens tokenizes bold and inline code safely without HTML injection', () => {
  const tokens = parseInlineTokens('Use **binary search** with `O(log n)` time.');
  assert.deepEqual(tokens, [
    { type: 'text', value: 'Use ' },
    { type: 'bold', value: 'binary search' },
    { type: 'text', value: ' with ' },
    { type: 'code', value: 'O(log n)' },
    { type: 'text', value: ' time.' },
  ]);
});
