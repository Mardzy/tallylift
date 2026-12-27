import { describe, expect, it } from 'vitest';
import type { ExerciseDisplay, Logs } from '../../../lib/types';
import { bestDay, chartPoints, daysOf, daysUsed, deleteRuleOf, historyView, loadOf } from './exerciseHistoryRules';

const day = (actual: Logs[string]['actual'], plan: Logs[string]['plan'] = []) => ({
  session: 'A',
  status: 'done',
  plan,
  actual,
});
const logs: Logs = {
  '2026-12-08': day([
    {
      exercise: 'Curl',
      sets: [
        { load: '20', reps: '9' },
        { load: '20', reps: '8' },
      ],
    },
  ]),
  '2026-12-01': day([{ exercise: 'Curl', sets: [{ load: '17.5', reps: '10' }] }]),
  '2026-12-04': day([{ exercise: 'Row', sets: [{ load: '50', reps: '8' }] }]),
  '2026-12-11': day([], [{ exercise: 'Curl', sets: [{ load: '20', reps: '10' }] }]),
};

describe('exercise history', () => {
  it('reads a load, with bodyweight as extra weight', () => {
    expect([loadOf('85'), loadOf('BW+10'), loadOf('BW'), loadOf('')]).toEqual([85, 10, 0, 0]);
  });

  it('lists the logged days oldest first, each with its top set', () => {
    expect(daysOf(logs, 'Curl').map(d => [d.date, d.top])).toEqual([
      ['2026-12-01', { load: '17.5', reps: '10' }],
      ['2026-12-08', { load: '20', reps: '9' }],
    ]);
    expect(daysOf(logs, 'Nope')).toEqual([]);
  });

  it('picks the heavier set, then the one with more reps, as the best', () => {
    const days = daysOf(
      {
        a: day([{ exercise: 'X', sets: [{ load: '60', reps: '5' }] }]),
        b: day([
          {
            exercise: 'X',
            sets: [
              { load: '60', reps: '6+' },
              { load: '50', reps: '12' },
            ],
          },
        ]),
      },
      'X',
    );
    expect(bestDay(days)?.date).toBe('b');
    expect(bestDay([])).toBeNull();
  });

  it('counts the days an exercise is planned or logged on', () => {
    expect(daysUsed(logs, 'Curl')).toBe(3);
    expect(daysUsed(logs, 'Nope')).toBe(0);
  });

  it('says why an exercise cannot be deleted', () => {
    const custom: ExerciseDisplay = { name: 'X', kit: '', side: '', custom: true };
    expect(deleteRuleOf({ ...custom, custom: false }, 0, true)).toBe('builtin');
    expect(deleteRuleOf(custom, 2, true)).toBe('used');
    expect(deleteRuleOf(custom, 0, false)).toBe('free');
    expect(deleteRuleOf(custom, 0, true)).toBe('split');
  });

  it('shows the best set and the newest days first, in the person\u2019s units', () => {
    const view = historyView(daysOf(logs, 'Curl'), 'metric');
    expect(view.best).toEqual({ set: '20 × 9', date: '2026-12-08' });
    expect(view.recent.map(r => r.date)).toEqual(['2026-12-08', '2026-12-01']);
    expect(view.recent[0]).toMatchObject({ sets: '20 × 9, 20 × 8', top: '20' });
    expect(historyView(daysOf(logs, 'Curl'), 'imperial').best?.set).toBe('44.1 × 9');
    expect(historyView([], 'metric')).toEqual({ best: null, recent: [] });
  });

  it('keeps only the five newest days', () => {
    const many: Logs = Object.fromEntries(
      Array.from({ length: 8 }, (_, i) => [
        `2026-12-0${i + 1}`,
        day([{ exercise: 'X', sets: [{ load: '10', reps: '5' }] }]),
      ]),
    );
    expect(historyView(daysOf(many, 'X'), 'metric').recent).toHaveLength(5);
  });

  it('places the chart points: heavier is higher, a flat trend sits in the middle', () => {
    const box = { width: 100, height: 50, pad: 10 };
    const rising = chartPoints(daysOf(logs, 'Curl'), box);
    expect(rising.map(p => [p.x, p.y])).toEqual([
      [10, 40],
      [90, 10],
    ]);
    const flat = chartPoints(
      daysOf(
        {
          a: day([{ exercise: 'X', sets: [{ load: '5', reps: '5' }] }]),
          b: day([{ exercise: 'X', sets: [{ load: '5', reps: '6' }] }]),
        },
        'X',
      ),
      box,
    );
    expect(flat.map(p => p.y)).toEqual([25, 25]);
  });
});
