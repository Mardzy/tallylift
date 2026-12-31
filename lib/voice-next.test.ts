import { describe, expect, test } from 'vitest';
import { nextSet, voiceDay } from './voice-next.ts';
import { parseLog } from './parse-log.ts';
import { buildSession } from './session.ts';

const day = (plan: string, actual = '') =>
  parseLog(
    `---\ndate: 2026-12-11\nsession: Push\nstatus: planned\n---\n\n## Plan\n${plan}\n${actual && `\n## Actual\n${actual}\n`}`,
  );
const rows = (plan: string, actual = '') => buildSession({ '2026-12-11': day(plan, actual) }, {}, '2026-12-11').rows;

describe('nextSet', () => {
  const plan = '- Bench: 80 x 8, 80 x 8\n- Row: 60 x 10';

  test('is the first exercise with sets left', () => {
    expect(nextSet(rows(plan))).toMatchObject({ row: { id: 'Bench' }, index: 0, load: '80', reps: '8' });
    expect(nextSet(rows(plan, '- Bench: 80x8, 80x7'))).toMatchObject({ row: { id: 'Row' }, index: 0 });
    expect(nextSet(rows(plan, '- Bench: 80x8, 80x7\n- Row: 60x10'))).toBeNull();
  });

  test('passes over an exercise marked done on Train', () => {
    expect(nextSet(rows(plan), ['Bench'])).toMatchObject({ row: { id: 'Row' } });
    expect(nextSet(rows(plan), ['Bench', 'Row'])).toBeNull();
  });

  test('takes turns in a superset', () => {
    const pair = '- Curl: 20 x 8, 20 x 8 — superset A\n- Dip: BW x 8, BW x 8 — superset A';
    expect(nextSet(rows(pair, '- Curl: 20x8'))).toMatchObject({ row: { id: 'Dip' }, index: 0 });
    expect(nextSet(rows(pair, '- Curl: 20x8\n- Dip: BWx8'))).toMatchObject({ row: { id: 'Curl' }, index: 1 });
  });
});

describe('voiceDay', () => {
  const logs = { '2026-12-11': day('- Bench: 80 x 8') };

  test('is the open workout', () => {
    expect(voiceDay(logs, {}, '2026-12-11', 12)).toMatchObject({ state: 'open', date: '2026-12-11' });
  });

  test('is done on the day it was finished, and no workout after that', () => {
    const done = { '2026-12-11': day('- Bench: 80 x 8', '- Bench: 80x8') };
    expect(voiceDay(done, {}, '2026-12-11', 12)).toEqual({ state: 'done', date: '2026-12-11' });
    expect(voiceDay(done, {}, '2026-12-12', 12)).toEqual({ state: 'no-workout' });
  });

  test('is no workout with nothing planned', () => {
    expect(voiceDay({}, {}, '2026-12-11', 12)).toEqual({ state: 'no-workout' });
  });
});
