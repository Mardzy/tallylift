// #577: plans whose date passed without being started move along by the bump rule. "Today" is always an argument.
import { describe, expect, test } from 'vitest';
import { bumpForActivity, bumpMissed, missedPlans } from '../lib/plans.ts';
import { parseLog } from '../lib/parse-log.ts';
import type { Logs } from '../lib/types.ts';
import { day } from './plan-helpers.ts';

const TODAY = '2026-12-10';
const planned = (session: string) => day(session, 0);
const withExtra = (extra: string) =>
  parseLog(`---\nsession: Push\nstatus: planned\n---\n\n## Plan\n- Leg Press: 60 x 10\n\n${extra}\n`);

describe('missedPlans', () => {
  test('past, planned, no sets: missed; today, ahead and finished days are not', () => {
    const logs: Logs = {
      '2026-12-07': planned('Push'),
      '2026-12-08': day('Pull', 2),
      '2026-12-10': planned('Legs'),
      '2026-12-12': planned('Push'),
    };
    expect(missedPlans(logs, TODAY)).toEqual(['2026-12-07']);
  });

  test('a past plan with a set logged is not missed, and one with cardio or notes cannot move so is left alone', () => {
    const logs: Logs = {
      '2026-12-06': day('Push', 1),
      '2026-12-07': withExtra('## Cardio\n- Run 30min'),
      '2026-12-08': withExtra('## Notes\nFelt ill.'),
    };
    expect(missedPlans(logs, TODAY)).toEqual([]);
  });
});

describe('a held day (any cardio or notes line, as the store counts it)', () => {
  test('a Cardio line without a dash still holds the plan: not missed, nothing bumps', () => {
    const logs: Logs = { '2026-12-07': withExtra('## Cardio\nRun 30 min'), '2026-12-12': planned('Pull') };
    expect(missedPlans(logs, TODAY)).toEqual([]);
    expect(bumpMissed(logs, TODAY)).toEqual([]);
  });
});

describe('bumpMissed around a held plan (#910)', () => {
  const held = withExtra('## Cardio\n- Run 30min');

  test('a held plan keeps its day; the missed plan moves once and nothing creeps', () => {
    const logs: Logs = { '2026-12-08': planned('Push'), '2026-12-12': held, '2026-12-14': planned('Legs') };
    const moves = bumpMissed(logs, TODAY);
    expect(moves).toEqual([
      { from: '2026-12-14', to: '2026-12-15' },
      { from: '2026-12-08', to: '2026-12-14' },
    ]);
    const after: Logs = { '2026-12-12': held, '2026-12-14': planned('Push'), '2026-12-15': planned('Legs') };
    expect(bumpMissed(after, TODAY)).toEqual([]);
  });

  test('with only a held plan ahead, the missed one comes to today', () => {
    const logs: Logs = { '2026-12-08': planned('Push'), '2026-12-12': held };
    expect(bumpMissed(logs, TODAY)).toEqual([{ from: '2026-12-08', to: TODAY }]);
  });
});

describe('bumpMissed', () => {
  test("today's own plan never shifts; a plan ahead does", () => {
    const logs: Logs = {
      '2026-12-08': planned('Push'),
      [TODAY]: planned('Legs'),
      '2026-12-12': planned('Pull'),
    };
    expect(bumpMissed(logs, TODAY)).toEqual([
      { from: '2026-12-12', to: '2026-12-13' },
      { from: '2026-12-08', to: '2026-12-12' },
    ]);
  });

  test('a day with only cardio blocks an extra day', () => {
    const cardio = parseLog('---\nsession: Cardio\nstatus: done\n---\n\n## Cardio\n- Run 30min\n');
    const logs: Logs = { '2026-12-08': planned('Push'), '2026-12-11': planned('Pull'), '2026-12-12': cardio };
    expect(bumpMissed(logs, TODAY)).toEqual([
      { from: '2026-12-11', to: '2026-12-13' },
      { from: '2026-12-08', to: '2026-12-11' },
    ]);
  });

  test('nothing planned, nothing missed: no moves', () => {
    expect(bumpMissed({}, TODAY)).toEqual([]);
    expect(bumpMissed({ '2026-12-12': planned('Push') }, TODAY)).toEqual([]);
  });

  test('one missed plan with nothing ahead moves to today', () => {
    expect(bumpMissed({ '2026-12-08': planned('Push') }, TODAY)).toEqual([{ from: '2026-12-08', to: TODAY }]);
  });

  test('today is taken by a day: the plan goes to the next free day', () => {
    const logs: Logs = { '2026-12-08': planned('Push'), [TODAY]: day('Legs', 1) };
    expect(bumpMissed(logs, TODAY)).toEqual([{ from: '2026-12-08', to: '2026-12-11' }]);
  });

  test('a missed plan takes the next planned date and every later plan moves one on, the last to a new day', () => {
    const logs: Logs = {
      '2026-12-08': planned('Push'),
      '2026-12-11': planned('Pull'),
      '2026-12-14': planned('Legs'),
    };
    // Last plan first: each target is free by the time it is used.
    expect(bumpMissed(logs, TODAY)).toEqual([
      { from: '2026-12-14', to: '2026-12-15' },
      { from: '2026-12-11', to: '2026-12-14' },
      { from: '2026-12-08', to: '2026-12-11' },
    ]);
  });

  test('several missed plans keep their order and the gaps ahead are kept', () => {
    const logs: Logs = {
      '2026-12-05': planned('Push'),
      '2026-12-07': planned('Pull'),
      '2026-12-13': planned('Legs'),
    };
    expect(bumpMissed(logs, TODAY)).toEqual([
      { from: '2026-12-13', to: '2026-12-15' },
      { from: '2026-12-07', to: '2026-12-14' },
      { from: '2026-12-05', to: '2026-12-13' },
    ]);
  });

  test('a swapped-in session that was done leaves nothing to bump; a later missed one still moves', () => {
    const logs: Logs = { '2026-12-07': day('Pull', 2), '2026-12-08': planned('Push') };
    expect(bumpMissed(logs, TODAY)).toEqual([{ from: '2026-12-08', to: TODAY }]);
  });

  test('extra days skip days that have a file and cross a month end', () => {
    const logs: Logs = {
      '2026-12-30': planned('Pull'),
      '2026-12-08': planned('Push'),
      '2026-12-31': day('Legs', 1),
    };
    expect(bumpMissed(logs, '2026-12-29')).toEqual([
      { from: '2026-12-30', to: '2027-01-01' },
      { from: '2026-12-08', to: '2026-12-30' },
    ]);
  });

  test('applying the moves one by one never lands on a taken date, and a second pass moves nothing', () => {
    const logs: Logs = {
      '2026-12-05': planned('Push'),
      '2026-12-07': planned('Pull'),
      '2026-12-11': planned('Legs'),
      '2026-12-12': planned('Push'),
    };
    const files = new Map(Object.entries(logs));
    for (const { from, to } of bumpMissed(logs, TODAY)) {
      expect(files.has(to)).toBe(false);
      files.set(to, files.get(from)!);
      files.delete(from);
    }
    expect([...files.keys()].sort()).toEqual(['2026-12-11', '2026-12-12', '2026-12-13', '2026-12-14']);
    expect([...files.entries()].sort().map(([, l]) => l.session)).toEqual(['Push', 'Pull', 'Legs', 'Push']);
    expect(bumpMissed(Object.fromEntries(files), TODAY)).toEqual([]);
  });
});

describe('bumpForActivity (#572)', () => {
  const cardio = parseLog('---\nsession: Cardio\nstatus: done\n---\n\n## Cardio\n- Run 30min\n');

  test('the planned session on the day and every later plan move one planned date along, last first', () => {
    const logs: Logs = { '2026-12-12': planned('Push'), '2026-12-14': planned('Pull'), '2026-12-15': planned('Legs') };
    expect(bumpForActivity(logs, '2026-12-12', TODAY)).toEqual([
      { from: '2026-12-15', to: '2026-12-16' },
      { from: '2026-12-14', to: '2026-12-15' },
      { from: '2026-12-12', to: '2026-12-14' },
    ]);
  });

  test('plans before the day stay; a day with a file is never the last target', () => {
    const logs: Logs = { '2026-12-11': planned('Push'), '2026-12-13': planned('Pull'), '2026-12-14': cardio };
    expect(bumpForActivity(logs, '2026-12-13', TODAY)).toEqual([{ from: '2026-12-13', to: '2026-12-15' }]);
  });

  test('a later plan with cardio or notes written on it stays; the others go around it', () => {
    const logs: Logs = {
      '2026-12-12': planned('Push'),
      '2026-12-13': withExtra('## Notes\nAway.'),
      '2026-12-14': planned('Pull'),
    };
    expect(bumpForActivity(logs, '2026-12-12', TODAY)).toEqual([
      { from: '2026-12-14', to: '2026-12-15' },
      { from: '2026-12-12', to: '2026-12-14' },
    ]);
  });

  test('nothing moves for a day with no plan, today, a past day, or a day that already holds cardio or notes', () => {
    const logs: Logs = {
      [TODAY]: planned('Legs'),
      '2026-12-12': planned('Push'),
      '2026-12-13': withExtra('## Cardio\n- Run 30min'),
      '2026-12-14': withExtra('## Notes\nAway.'),
    };
    for (const date of ['2026-12-11', TODAY, '2026-12-08', '2026-12-13', '2026-12-14'])
      expect(bumpForActivity(logs, date, TODAY)).toEqual([]);
    expect(bumpForActivity({}, '2026-12-12', TODAY)).toEqual([]);
  });
});
