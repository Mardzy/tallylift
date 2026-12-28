import { describe, expect, test } from 'vitest';
import { parseLog } from './parse-log.ts';
import { editDayPlan, editDaySuperset } from './plan-edit.ts';
import { buildSession } from './session.ts';
import { breakAfter, linkNext, supersetOf, unlink, withSuperset } from './superset.ts';

describe('the tag', () => {
  test('is read alone or before the rest of a note, not inside ordinary words', () => {
    expect(supersetOf('superset A')).toBe('A');
    expect(supersetOf('Superset b; record L/R')).toBe('B');
    expect(supersetOf('superset a bit heavy')).toBeNull();
    expect(supersetOf('felt strong; superset A')).toBeNull();
    expect(supersetOf(undefined)).toBeNull();
  });

  test('is set and taken off without touching the rest of the note', () => {
    expect(withSuperset('record L/R', 'A')).toBe('superset A; record L/R');
    expect(withSuperset('superset A; record L/R', 'B')).toBe('superset B; record L/R');
    expect(withSuperset('superset A; record L/R', null)).toBe('record L/R');
    expect(withSuperset('superset A', null)).toBe('');
  });
});

describe('groups', () => {
  test('joining takes a free letter, or the letter one of the two already has', () => {
    expect(linkNext([null, null], 0)).toEqual(['A', 'A']);
    expect(linkNext(['A', 'A', null, null], 2)).toEqual(['A', 'A', 'B', 'B']);
    expect(linkNext(['A', 'A', null], 1)).toEqual(['A', 'A', 'A']);
    expect(linkNext([null, 'A', 'A'], 0)).toEqual(['A', 'A', 'A']);
    expect(linkNext(['A', 'A', 'B', 'B'], 1)).toEqual(['A', 'A', 'A', 'A']);
    expect(linkNext([null], 0)).toEqual([null]);
  });

  test('leaving or splitting a group never leaves a group of one', () => {
    expect(unlink(['A', 'A'], 0)).toEqual([null, null]);
    expect(unlink(['A', 'A', 'A'], 1)).toEqual(['A', null, 'A']);
    expect(breakAfter(['A', 'A', 'A'], 0)).toEqual([null, 'B', 'B']);
    expect(breakAfter(['A', 'A', 'A', 'A'], 1)).toEqual(['A', 'A', 'B', 'B']);
    expect(breakAfter(['A', 'A'], 0)).toEqual([null, null]);
  });
});

const DAY = [
  '---',
  'date: 2026-12-01',
  'status: planned',
  '---',
  '',
  '## Plan',
  '- Cable Curl: 10 x 10, 10 x 10',
  '- Katana Extension: 12 x 12 — record L/R',
  '- Row: 40 x 8',
  '',
  '## Notes',
  'kept',
  '',
].join('\r\n');

describe("a day's plan", () => {
  const none = new Map<string, string>();

  test('gets and loses its tags, every other byte unchanged', () => {
    const linked = editDaySuperset(DAY, 'Cable Curl', 'link', none);
    expect(linked).toBe(
      DAY.replace('10 x 10, 10 x 10', '10 x 10, 10 x 10 — superset A').replace(
        '— record L/R',
        '— superset A; record L/R',
      ),
    );
    expect(editDaySuperset(linked, 'Cable Curl', 'unlink', none)).toBe(DAY);
  });

  test('is left alone for an exercise it does not plan, or with nothing to do', () => {
    expect(editDaySuperset(DAY, 'Squat', 'link', none)).toBe(DAY);
    expect(editDaySuperset(DAY, 'Row', 'link', none)).toBe(DAY);
    expect(editDaySuperset(DAY, 'Row', 'unlink', none)).toBe(DAY);
  });

  test('shows no superset for tags moved apart, and keeps them in the file', () => {
    const apart = DAY.replace('10 x 10, 10 x 10', '10 x 10 — superset A').replace('40 x 8', '40 x 8 — superset A');
    const rows = buildSession({ '2026-12-01': parseLog(apart) }, {}, '2026-12-01').rows;
    expect(rows.map(r => r.superset)).toEqual([undefined, undefined, undefined]);
  });

  test('keeps the superset when one of its exercises is swapped', () => {
    const linked = editDaySuperset(DAY, 'Cable Curl', 'link', none);
    const result = editDayPlan(linked, { from: 'Cable Curl', to: 'Hammer Curl', logs: {} }, none);
    expect('text' in result && result.text).toMatch(/- Hammer Curl: .* — superset A\r\n/);
  });
});
