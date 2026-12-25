import { describe, expect, it } from 'vitest';
import type { Logs, ParsedLog } from '../../../lib/types';
import {
  groupByMonth,
  newestFirst,
  reviewLabel,
  tileFor,
  visibleMonths,
  visibleReviews,
  type MonthGroup,
} from './resultsModel';

const log = (session: string, sets: number): ParsedLog => ({
  session,
  status: sets ? 'done' : 'planned',
  plan: [],
  actual: sets ? [{ exercise: 'Row', sets: Array.from({ length: sets }, () => ({ load: '50', reps: '8' })) }] : [],
});

describe('groupByMonth', () => {
  const logs: Logs = {
    '2026-11-30': log('Legs', 3),
    '2026-12-04': log('Pull A', 2),
    '2026-12-11': log('Push A', 0),
    '2025-12-01': log('Push B', 1),
  };

  it('lists months newest first and the days newest first inside them', () => {
    const groups = groupByMonth(logs, '2026-12-20');
    expect(groups.map(g => g.label)).toEqual(['Dec. 2026', 'Nov. 2026', 'Dec. 2025']);
    expect(groups[0]?.days.map(d => d.day)).toEqual(['2026-12-11', '2026-12-04']);
  });

  it('counts the sets done and keeps a day with none at 0', () => {
    const [dec] = groupByMonth(logs, '2026-12-20');
    expect(dec?.days.map(d => d.sets)).toEqual([0, 2]);
    expect(dec?.days[1]?.date).toBe("Dec. 4 '26");
  });

  it('marks an empty day upcoming from today on, and missed before it (#756)', () => {
    const rows = (today: string) => groupByMonth({ ...logs, '2026-12-25': log('Pull A', 0) }, today)[0]?.days;
    expect(rows('2026-12-25')?.map(d => [d.day, d.upcoming])).toEqual([
      ['2026-12-25', true],
      ['2026-12-11', false],
      ['2026-12-04', false],
    ]);
    expect(rows('2026-12-26')?.[0]?.upcoming).toBe(false);
  });

  it('is empty without logs', () => {
    expect(groupByMonth({}, '2026-12-20')).toEqual([]);
  });
});

describe('tileFor', () => {
  it('follows the session colours, any case, and falls back to red', () => {
    expect(tileFor('push a')).toBe('blue');
    expect(tileFor('Legs')).toBe('orange');
    expect(tileFor('Some one-off')).toBe('red');
  });
});

describe('reviewLabel', () => {
  it('reads a week id, marks a dry run and leaves other ids alone', () => {
    expect(reviewLabel('2026-W50')).toBe('Week 50, 2026');
    expect(reviewLabel('2026-W05-mock')).toBe('Week 5, 2026 (dry run)');
    expect(reviewLabel('custom')).toBe('custom');
  });
});

describe('newestFirst', () => {
  it('reverses without changing the input', () => {
    const ids = ['a', 'b'];
    expect(newestFirst(ids)).toEqual(['b', 'a']);
    expect(ids).toEqual(['a', 'b']);
  });
});

describe('visibleMonths', () => {
  const group = (key: string): MonthGroup => ({ key, label: key, days: [] });
  const all = ['2026-12', '2026-11', '2026-10', '2026-09', '2026-08'].map(group);

  it('keeps the newest months', () => {
    expect(visibleMonths(all, 2, null).map(m => m.key)).toEqual(['2026-12', '2026-11']);
  });
  it('reaches back to the picked day', () => {
    expect(visibleMonths(all, 2, '2026-09-04')).toHaveLength(4);
  });
  it('ignores a picked day that is not logged', () => {
    expect(visibleMonths(all, 2, '2020-01-01')).toHaveLength(2);
  });
});

describe('visibleReviews', () => {
  const ids = ['2026-W50', '2026-W49', '2026-W48', '2026-W47', '2026-W46'];
  it('keeps the newest reviews', () => {
    expect(visibleReviews(ids, 2, null)).toEqual(['2026-W50', '2026-W49']);
  });
  it('reaches back to the picked review', () => {
    expect(visibleReviews(ids, 2, '2026-W47')).toHaveLength(4);
  });
});
