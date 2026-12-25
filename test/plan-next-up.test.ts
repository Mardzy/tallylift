// Silo 2: what comes next after a finished, skipped, one-off or never-logged day. "Today" is always an argument.
import { describe, expect, test } from 'vitest';
import { activeDates, isAbandoned, isComplete, nextUp, planNext, startedHistory } from '../lib/active.ts';
import { sessionIndex } from '../lib/api.ts';
import { parseLog } from '../lib/parse-log.ts';
import { ageOn } from '../lib/dates.ts';
import { parseProgram } from '../lib/program.ts';
import { planToLog, customPlan } from '../lib/templates.ts';
import type { ExerciseNames, Logs } from '../lib/types.ts';
import { plannedDates, upcomingPlans } from '../lib/session.ts';
import { day, program } from './plan-helpers.ts';

const PPL = program(['Push', 'Pull', 'Legs'], ['Push', 'Pull', 'Legs', 'Hockey']);
const next = (logs: Logs, counting: string[] = []) => nextUp(parseProgram(PPL), logs, counting)?.name;
const session = (text: string | undefined) => text?.match(/^session: (.*)$/m)?.[1];

describe('next up after a finished day', () => {
  test('moves one step on, and wraps round', () => {
    expect(next({})).toBe('Push');
    expect(next({ '2026-12-01': day('Push') })).toBe('Pull');
    expect(next({ '2026-12-01': day('Push'), '2026-12-02': day('Pull'), '2026-12-03': day('Legs') })).toBe('Push');
  });
  test('Today plans it the next day, dated with the given today', () => {
    const out = planNext({ '2026-12-01': day('Push') }, PPL, '2026-12-02');
    expect(out?.date).toBe('2026-12-02');
    expect(out?.text).toContain('date: 2026-12-02');
    expect(session(out?.text)).toBe('Pull');
  });
  test('a day finished today stays on screen until the given today moves on', () => {
    const logs = { '2026-12-01': day('Push') };
    expect(planNext(logs, PPL, '2026-12-01')).toBeNull();
    expect(planNext(logs, PPL, '2026-12-02')).not.toBeNull();
  });
  test('history is read in date order, not insertion order', () => {
    expect(next({ '2026-12-02': day('Pull'), '2026-12-01': day('Push') })).toBe('Legs');
  });
});

describe('next up after a skipped day', () => {
  test('days off in between change nothing: the rotation goes by sessions, not the calendar', () => {
    const logs = { '2026-12-01': day('Push') };
    expect(session(planNext(logs, PPL, '2026-12-09')?.text)).toBe('Pull');
    expect(planNext(logs, PPL, '2026-12-09')?.date).toBe('2026-12-09');
  });
  test('doing a different session from the rotation leaves the bumped one next (changed by #29: it used to skip ahead and wrap to Push)', () => {
    expect(next({ '2026-12-01': day('Push'), '2026-12-02': day('Legs') })).toBe('Pull');
  });
  test('a day started but not finished still counts as done for the rotation', () => {
    const logs = { '2026-12-01': day('Push', 1, 3) };
    expect(isComplete(logs['2026-12-01'])).toBe(false);
    expect(next(logs)).toBe('Pull');
    expect(planNext(logs, PPL, '2026-12-01')).toBeNull(); // still in progress today, so Today keeps it
  });
  test('a day started but not finished on an earlier date is not today: a new day is offered, not the old date (#762)', () => {
    const logs = { '2026-12-25': day('Push', 1, 3) };
    expect(session(planNext(logs, PPL, '2026-12-29')?.text)).toBe('Push'); // the abandoned session again
    expect(planNext(logs, PPL, '2026-12-29')?.date).toBe('2026-12-29');
    expect(logs['2026-12-25']?.actual[0]?.sets).toHaveLength(1); // the old day is left as logged
  });
});

describe('next up after a one-off', () => {
  test('a session outside the rotation does not move it', () => {
    expect(next({ '2026-12-01': day('Push'), '2026-12-02': day('Legs with a friend') })).toBe('Pull');
  });
  test('a spare session in the split but not in the rotation does not move it either', () => {
    expect(next({ '2026-12-01': day('Push'), '2026-12-02': day('Hockey') })).toBe('Pull');
  });
  test("after a finished one-off, Today plans the rotation's next session", () => {
    const logs = { '2026-12-01': day('Push'), '2026-12-02': day('Legs with a friend') };
    expect(session(planNext(logs, PPL, '2026-12-03')?.text)).toBe('Pull');
  });
});

describe('next up after a planned day that was never logged', () => {
  const logs = { '2026-12-01': day('Push'), '2026-12-02': day('Pull', 0) };
  test('it does not count: the rotation still waits for that session', () => {
    expect(startedHistory(logs)).toEqual(['Push']);
    expect(next(logs)).toBe('Pull');
  });
  test("today's planned session is counted when asked, so Next up shows the one after it", () => {
    expect(next(logs, ['Pull'])).toBe('Legs');
  });
  test('Today keeps showing it on later days instead of planning another', () => {
    expect(planNext(logs, PPL, '2026-12-05')).toBeNull();
  });
});

describe('only done days count, the same days the coach counts', () => {
  const withStatus = (name: string, status: string) =>
    parseLog(`---\nsession: ${name}\nstatus: ${status}\n---\n\n## Actual\n- Leg Press: 60x10\n`);
  test('sets on a day still marked planned or skipped do not move the rotation', () => {
    expect(startedHistory({ '2026-12-01': day('Push'), '2026-12-02': withStatus('Pull', 'planned') })).toEqual([
      'Push',
    ]);
    expect(startedHistory({ '2026-12-01': day('Push'), '2026-12-02': withStatus('Pull', 'skipped') })).toEqual([
      'Push',
    ]);
  });
  test('a quoted done counts', () => {
    expect(startedHistory({ '2026-12-01': withStatus('Push', '"done"') })).toEqual(['Push']);
  });
  test('a done day with only cardio does not count', () => {
    const cardio = parseLog('---\nsession: Push\nstatus: done\n---\n\n## Cardio\n- Spin 30 min\n');
    expect(startedHistory({ '2026-12-01': cardio })).toEqual([]);
  });
});

describe('Today only plans from an active split', () => {
  test('a paused or ended split, or no program, plans nothing', () => {
    expect(planNext({}, program(['Push', 'Pull'], ['Push', 'Pull'], 'paused'), '2026-12-01')).toBeNull();
    expect(planNext({}, program(['Push', 'Pull'], ['Push', 'Pull'], 'ended'), '2026-12-01')).toBeNull();
    expect(planNext({}, null, '2026-12-01')).toBeNull();
  });
  test('no rotation line falls back to the order the sessions are listed in', () => {
    const md = program([], ['Upper', 'Lower']);
    expect(nextUp(parseProgram(md), { '2026-12-01': day('Upper') })?.name).toBe('Lower');
  });
});

describe('dates are arguments, never the clock', () => {
  test('planToLog dates the log with the date it is given', () => {
    const plan = customPlan(['A']);
    plan.sessions[0]!.slots.push({ exercise: 'Leg Press', sets: 2, reps: [8, 12], kg: 0 });
    expect(planToLog(plan, '2031-02-03')).toContain('date: 2031-02-03\nsession: A');
    expect(planToLog(plan, '2031-02-03')).toContain('- Leg Press: BW x 8-12, BW x 8-12');
  });
  test('ageOn needs the day to count to', () => {
    expect(ageOn('1990-06-15', '2026-06-14')).toBe(35);
    expect(ageOn('1990-06-15', '2026-06-15')).toBe(36);
  });
});

describe("bump, don't skip (#29)", () => {
  const FIVE = ['Push A', 'Pull A', 'Legs', 'Push B', 'Pull B'];
  const nextAfter = (rotation: string[], done: string[], sessions?: string[]) => {
    const md = program(rotation, sessions ?? [...new Set(rotation)]);
    const logs: Logs = Object.fromEntries(done.map((s, i) => [`2026-01-${String(i + 1).padStart(2, '0')}`, day(s)]));
    return nextUp(parseProgram(md), logs)?.name;
  };
  test('a swapped session leaves the bumped one next, then carries on', () => {
    expect(nextAfter(FIVE, ['Push A', 'Legs'])).toBe('Pull A');
    expect(nextAfter(FIVE, ['Push A', 'Legs', 'Pull A'])).toBe('Push B');
  });
  test('an activity or one-off on the day a session is due leaves it next up', () => {
    expect(nextAfter(FIVE, ['Push A', 'Hockey'], [...FIVE, 'Hockey'])).toBe('Pull A');
    expect(nextAfter(FIVE, ['Push A', 'Hockey', 'Pull A'], [...FIVE, 'Hockey'])).toBe('Legs');
  });
  test('two swaps in a row leave Pull A next, then Pull B', () => {
    expect(nextAfter(FIVE, ['Push A', 'Legs', 'Push B'])).toBe('Pull A');
    expect(nextAfter(FIVE, ['Push A', 'Legs', 'Push B', 'Pull A'])).toBe('Pull B');
  });
  test('the end of a cycle in order wraps to Push A', () => {
    expect(nextAfter(FIVE, FIVE)).toBe('Push A');
  });
  test('a whole cycle out of turn gives the bumped session, never the one just done', () => {
    const four = ['Push A', 'Pull A', 'Push B', 'Pull B'];
    expect(nextAfter(four, ['Push A'])).toBe('Pull A');
    expect(nextAfter(four, ['Pull A', 'Push B', 'Pull B', 'Push A'])).toBe('Pull A');
  });
  test('a rotation that lists a session twice comes round in order', () => {
    const rot = ['Push', 'Pull', 'Push', 'Legs'];
    expect(nextAfter(rot, ['Push'])).toBe('Pull');
    expect(nextAfter(rot, ['Push', 'Pull'])).toBe('Push');
    expect(nextAfter(rot, ['Push', 'Pull', 'Push'])).toBe('Legs');
    expect(nextAfter(rot, ['Push', 'Pull', 'Push', 'Legs'])).toBe('Push');
    // Push, Pull, Push: the last Push is followed by the first one again, not skipped to Pull
    expect(nextAfter(['Push', 'Pull', 'Push'], ['Push', 'Pull', 'Push'])).toBe('Push');
  });
  test('names compare case-insensitively', () => {
    expect(nextAfter(FIVE, ['push a', 'LEGS'])).toBe('Pull A');
  });
  test('old repeats do not change today (made-up dates and sequence, no real data)', () => {
    const rot = ['Push A', 'Pull A', 'Push B', 'Pull B'];
    const seq =
      'Legs, Push B, Push A, Pull A, Pull B, Legs, Push A, Pull A, Push B, Pull A, Pull A, Push B, Pull B, Pull B, Push B, Legs, Push A, Pull A, Push B, Pull B, Legs, Push B, Push A, Pull A, Push B, Pull B, Legs, Push A, Pull A'.split(
        ', ',
      );
    expect(nextAfter(rot, seq, [...rot, 'Legs'])).toBe('Push B');
  });
});

describe('plans dated ahead (#31)', () => {
  const ahead = { '2026-12-01': day('Push'), '2026-12-10': day('Legs', 0) };
  test('a future planned day does not stop Today offering the next session', () => {
    expect(session(planNext(ahead, PPL, '2026-12-02')?.text)).toBe('Pull');
  });
  test('the future plan is an upcoming plan until it is started or its date comes', () => {
    expect(upcomingPlans(ahead, '2026-12-02')).toEqual(['2026-12-10']);
    expect(upcomingPlans(ahead, '2026-12-10')).toEqual([]);
    expect(planNext(ahead, PPL, '2026-12-10')).toBeNull();
  });
  test('plannedDates stops at today, and is unchanged without it', () => {
    expect(plannedDates(ahead, '2026-12-02')).toEqual(['2026-12-01']);
    expect(plannedDates(ahead)).toEqual(['2026-12-01', '2026-12-10']);
  });
});

describe('a past plan that cannot move (#599)', () => {
  const held = parseLog(
    '---\nsession: Push\nstatus: planned\n---\n\n## Plan\n- Leg Press: 60 x 10\n\n## Notes\nFelt ill.\n',
  );
  test('is not the day in progress, so Train plans the next session', () => {
    expect(plannedDates({ '2026-12-01': held }, '2026-12-05')).toEqual([]);
    expect(plannedDates({ '2026-12-01': held }, '2026-12-01')).toEqual(['2026-12-01']);
    expect(planNext({ '2026-12-01': held }, PPL, '2026-12-05')?.date).toBe('2026-12-05');
  });
});

describe('upcomingPlans (#31)', () => {
  const started = parseLog(
    '---\nsession: Legs\nstatus: done\n---\n\n## Plan\n- Leg Press: 60 x 10\n\n## Actual\n- Leg Press: 60x10\n',
  );
  test('leaves out a day ahead that is done or has sets, and shows a started day ahead as a planned day', () => {
    const logs = { '2026-12-01': day('Push'), '2026-12-10': started, '2026-12-11': day('Pull', 0) };
    expect(upcomingPlans(logs, '2026-12-02')).toEqual(['2026-12-11']);
    expect(plannedDates(logs, '2026-12-02')).toEqual(['2026-12-01', '2026-12-10']);
    const skipped = parseLog('---\nsession: Legs\nstatus: skipped\n---\n\n## Plan\n- Leg Press: 60 x 10\n');
    expect(upcomingPlans({ '2026-12-10': skipped }, '2026-12-02')).toEqual([]);
  });
});

const NAMES = { 'Leg Press': { name: 'Leg Press', kit: '', side: '' } } as ExerciseNames;

describe('a half-finished earlier day (#762)', () => {
  const half = { '2026-12-25': day('Push', 1, 3) };
  const repeat = { '2026-12-24': day('Push'), '2026-12-25': day('Pull', 1, 3) };

  test('it is abandoned from the next day on, not before', () => {
    expect(isAbandoned(half, '2026-12-25', '2026-12-25')).toBe(false);
    expect(isAbandoned(half, '2026-12-25', '2026-12-26')).toBe(true);
    expect(isAbandoned({ '2026-12-25': day('Push') }, '2026-12-25', '2026-12-29')).toBe(false); // finished
    expect(isAbandoned({ '2026-12-25': day('Push', 0, 3) }, '2026-12-25', '2026-12-29')).toBe(false); // never started
  });
  test('a workout running past midnight is not split: yesterday stays active until 05:00', () => {
    expect(planNext(half, PPL, '2026-12-26', 0)).toBeNull(); // 00:05
    expect(planNext(half, PPL, '2026-12-26', 4)).toBeNull(); // 04:59
    expect(planNext(half, PPL, '2026-12-26', 5)?.date).toBe('2026-12-26'); // 05:00
    expect(activeDates(half, '2026-12-26', 1)).toEqual(['2026-12-25']);
    expect(activeDates(half, '2026-12-26', 5)).toEqual([]);
  });
  test('the grace covers yesterday only, not older days', () => {
    expect(planNext(half, PPL, '2026-12-27', 0)?.date).toBe('2026-12-27');
  });
  test('the day Train opens on is the half-finished one in the grace and not after it', () => {
    const idx = (today: string, hour?: number) => sessionIndex(half, NAMES, {}, today, hour);
    expect(idx('2026-12-25').initialDate).toBe('2026-12-25');
    expect(idx('2026-12-26', 0).initialDate).toBe('2026-12-25');
    expect(idx('2026-12-29').initialDate).toBeNull(); // nothing to write on: Train offers a new day
    expect(idx('2026-12-29').dates).toEqual(['2026-12-25']); // still listed for Results and the week
  });
  test('it does not advance the rotation: the same session is offered again', () => {
    expect(next(repeat)).toBe('Legs'); // the coach plugin counts the half day
    expect(session(planNext(repeat, PPL, '2026-12-29')?.text)).toBe('Pull');
  });
  test('an older unfinished day under a newer finished one is left as before', () => {
    const logs = { '2026-12-20': day('Push', 1, 3), '2026-12-25': day('Pull') };
    expect(session(planNext(logs, PPL, '2026-12-29')?.text)).toBe('Legs');
  });
});
