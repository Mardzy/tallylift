// Silo 2: several weeks of the rotation laid over chosen weekdays (#876).
import { describe, expect, test } from 'vitest';
import { planWeeks, type WeeksRequest } from '../lib/plans.ts';
import { parseProgram } from '../lib/program.ts';
import { day } from './plan-helpers.ts';

const session = (name: string, exercises = true) =>
  `### ${name}\n${exercises ? '| Slot | Exercise | Sets |\n|---|---|---|\n| 1 | Leg Press | 2x8 |\n' : 'Walk.\n'}`;
const program = (rotation: string, ...sessions: string[]) =>
  parseProgram(`# Program: T\n\n## Meta\n- rotation: ${rotation}\n\n## Sessions\n${sessions.join('\n')}`);
const PPL = program('Push → Pull → Legs', session('Push'), session('Pull'), session('Legs'));
// 2026-12-28 is a Monday; the range crosses into 2027.
const request: WeeksRequest = { weekdays: [1, 3, 5], weeks: 2, start: '2026-12-28', first: 'Push' };
const names = (r: ReturnType<typeof planWeeks>) => r!.plans.map(p => p.session);

describe('planWeeks', () => {
  test('dates the rotation on the chosen weekdays, in order, across the new year', () => {
    const r = planWeeks(PPL, {}, request)!;
    expect(r.plans.map(p => p.date)).toEqual([
      '2026-12-28',
      '2026-12-30',
      '2027-01-01',
      '2027-01-04',
      '2027-01-06',
      '2027-01-08',
    ]);
    expect(names(r)).toEqual(['Push', 'Pull', 'Legs', 'Push', 'Pull', 'Legs']);
    expect(r.skipped).toEqual([]);
  });

  test('4 weeks from the middle of a week is 28 days from that date; Sunday is 7', () => {
    const r = planWeeks(PPL, {}, { ...request, weekdays: [7], weeks: 4, start: '2026-12-30', first: 'Legs' })!;
    expect(r.plans.map(p => p.date)).toEqual(['2027-01-03', '2027-01-10', '2027-01-17', '2027-01-24']);
    expect(names(r)).toEqual(['Legs', 'Push', 'Pull', 'Legs']);
  });

  test('a day with a session or plan is skipped and its session moves to the next free day', () => {
    const logs = { '2026-12-28': day('Legs', 0), '2026-12-30': day('Legs') };
    const r = planWeeks(PPL, logs, request)!;
    expect(r.skipped).toEqual(['2026-12-28', '2026-12-30']);
    expect(r.plans[0]).toEqual({ date: '2027-01-01', session: 'Push' });
  });

  test('passes over a session with no exercises, and refuses it or an unknown one as the first', () => {
    const p = program('Push → Rest → Pull', session('Push'), session('Rest', false), session('Pull'));
    expect(names(planWeeks(p, {}, request))).toEqual(['Push', 'Pull', 'Push', 'Pull', 'Push', 'Pull']);
    expect(planWeeks(p, {}, { ...request, first: 'Rest' })).toBeNull();
    expect(planWeeks(p, {}, { ...request, first: 'Legs' })).toBeNull();
  });

  test('a session twice in the rotation starts at the place that is due next', () => {
    const p = program('A → B → A → C', session('A'), session('B'), session('C'));
    const at = { ...request, first: 'A' };
    expect(names(planWeeks(p, {}, at)).slice(0, 4)).toEqual(['A', 'B', 'A', 'C']);
    const done = { '2026-12-20': day('A'), '2026-12-21': day('B') };
    expect(names(planWeeks(p, done, at)).slice(0, 4)).toEqual(['A', 'C', 'A', 'B']);
  });
});
