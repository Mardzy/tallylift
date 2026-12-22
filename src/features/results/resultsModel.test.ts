import { describe, expect, it } from 'vitest';
import type { Logs, ParsedLog } from '../../../lib/types';
import { groupByMonth, newestFirst, reviewLabel, tileFor } from './resultsModel';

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
    const groups = groupByMonth(logs);
    expect(groups.map(g => g.label)).toEqual(['Dec. 2026', 'Nov. 2026', 'Dec. 2025']);
    expect(groups[0]?.days.map(d => d.day)).toEqual(['2026-12-11', '2026-12-04']);
  });

  it('counts the sets done and keeps a day with none at 0', () => {
    const [dec] = groupByMonth(logs);
    expect(dec?.days.map(d => d.sets)).toEqual([0, 2]);
    expect(dec?.days[1]?.date).toBe("Dec. 4 '26");
  });

  it('is empty without logs', () => {
    expect(groupByMonth({})).toEqual([]);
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
