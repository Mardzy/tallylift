import { describe, expect, it } from 'vitest';
import { datesUpTo, weekDays } from './weekDays';

describe('weekDays', () => {
  it('starts on Monday and holds seven days', () => {
    const days = weekDays('2026-12-11', []); // a Friday
    expect(days.map(d => d.date)).toEqual([
      '2026-12-07',
      '2026-12-08',
      '2026-12-09',
      '2026-12-10',
      '2026-12-11',
      '2026-12-12',
      '2026-12-13',
    ]);
    expect(days.filter(d => d.today).map(d => d.date)).toEqual(['2026-12-11']);
  });

  it('on a Sunday the week ends today, and it crosses a month and a year', () => {
    const days = weekDays('2026-12-27', []);
    expect(days[0]?.date).toBe('2026-12-21');
    expect(days[6]?.today).toBe(true);
    expect(weekDays('2027-01-01', []).map(d => d.date)).toEqual([
      '2026-12-28',
      '2026-12-29',
      '2026-12-30',
      '2026-12-31',
      '2027-01-01',
      '2027-01-02',
      '2027-01-03',
    ]);
  });

  it('marks the days that have a log', () => {
    const days = weekDays('2026-12-11', ['2026-12-08', '2026-12-11', '2026-11-01']);
    expect(days.filter(d => d.logged).map(d => d.date)).toEqual(['2026-12-08', '2026-12-11']);
  });
});

describe('datesUpTo', () => {
  it('leaves out a plan dated after today', () => {
    expect(datesUpTo({ '2026-12-10': 1, '2026-12-11': 1, '2026-12-12': 1 }, '2026-12-11')).toEqual([
      '2026-12-10',
      '2026-12-11',
    ]);
    const days = weekDays('2026-12-11', datesUpTo({ '2026-12-11': 1, '2026-12-12': 1 }, '2026-12-11'));
    expect(days.filter(d => d.logged).map(d => d.date)).toEqual(['2026-12-11']);
  });
});
