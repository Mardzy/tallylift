import { describe, expect, it } from 'vitest';
import { SAMPLE_CTX, changedByStore, runCommand, sampleFiles } from './test-helpers.ts';
import { deleteSet, editSet, firstWithSetsLeft, logSets, resolveName, startSession, swapSession } from './sets.ts';
import { parseLog } from '../parse-log.ts';

const DAY = 'athletes/sam/log/2026-12-11.md';
const IMPERIAL = { ...SAMPLE_CTX, units: 'imperial' as const };
/** Sample data plus app-made exercises, for names the split doesn't have. */
const withExercises = (): Record<string, string> => ({
  ...sampleFiles(),
  'exercises.app.json': JSON.stringify({
    'Cable Row': { name: 'Cable Row', kit: '', side: '' },
    'Pull-up': { name: 'Pull-up', kit: '', side: '', aliases: ['chin'] },
  }),
});
/** Sample data without the planned 12-11 day, so a session is due today. */
const nothingPlanned = (): Record<string, string> => {
  const files = sampleFiles();
  delete files[DAY];
  return files;
};

describe('log_sets', () => {
  it('writes what Train writes for the same sets', async () => {
    const input = {
      date: '2026-12-11',
      exercise: 'Cable Curl',
      sets: [
        { load: 20, reps: 10 },
        { load: 15, reps: 9 },
      ],
    };
    const { result, changed } = await runCommand(logSets, input);
    const viaStore = await changedByStore(async store => {
      await store.appendSet('sam', '2026-12-11', 'Cable Curl', '20', '10');
      await store.appendSet('sam', '2026-12-11', 'Cable Curl', '15', '9');
    });
    expect(changed).toEqual(viaStore);
    expect(Object.keys(changed)).toEqual([DAY]);
    expect(result).toMatchObject({ ok: true, value: { exercise: 'Cable Curl', first: 1 } });
    expect(result.wrote.map(w => w.path)).toEqual([DAY]);
  });

  it('refuses a date after today and writes nothing (#918)', async () => {
    const input = { date: '2027-12-12', exercise: 'Cable Curl', sets: [{ load: 60, reps: 8 }] };
    const { result, changed } = await runCommand(logSets, input);
    expect(result).toMatchObject({ ok: false, code: 'invalid_input', detail: { issues: [{ path: ['date'] }] } });
    expect(changed).toEqual({});
  });

  it('stores imperial input as kg with the screens’ rounding', async () => {
    const sets = [
      { load: 45, reps: 10 },
      { bodyweight: true, load: 22.5, reps: 8 },
    ];
    const { result, changed } = await runCommand(logSets, { exercise: 'Cable Curl', sets }, IMPERIAL);
    const viaStore = await changedByStore(async store => {
      await store.appendSet('sam', '2026-12-12', 'Cable Curl', '20.41', '10');
      await store.appendSet('sam', '2026-12-12', 'Cable Curl', 'BW+10.21', '8');
    });
    expect(changed).toEqual(viaStore);
    expect(result).toMatchObject({ ok: true, value: { sets: [{ load: '45', reps: '10' }, { load: 'BW+22.5' }] } });
  });

  it('writes plain bodyweight, assisted bodyweight, and loads past the old 1000 kg and 100 rep limits', async () => {
    const sets = [
      { bodyweight: true, reps: 12 },
      { bodyweight: true, load: -20, reps: 8 },
      { load: 1200, reps: 150 },
    ];
    const { changed } = await runCommand(logSets, { exercise: 'chin', sets }, SAMPLE_CTX, withExercises());
    expect(changed['athletes/sam/log/2026-12-12.md']).toContain('- Pull-up: BWx12, BW-20x8, 1200x150\n');
  });

  it('puts sets with no exercise named on the first exercise of the day with sets left', async () => {
    const date = '2026-12-11';
    const first = await runCommand(logSets, { date, sets: [{ load: 62.5, reps: 8 }] });
    expect(first.result).toMatchObject({ ok: true, value: { exercise: 'Underhand Lat Pulldown', first: 1 } });
    const seed = { ...sampleFiles(), [DAY]: `${sampleFiles()[DAY]}\n## Actual\n- Lat pulldown: 62.5x8, 50x10, 50x9\n` };
    const next = await runCommand(logSets, { date, sets: [{ load: 20, reps: 10 }] }, SAMPLE_CTX, seed);
    expect(next.result).toMatchObject({ ok: true, value: { exercise: 'Cable Curl', first: 1 } });
  });

  it('asks which exercise when the day has no workout with sets left', async () => {
    const { result, changed } = await runCommand(logSets, { sets: [{ load: 20, reps: 10 }] });
    expect(result).toMatchObject({ ok: false, code: 'not_found', detail: { candidates: [] } });
    expect(changed).toEqual({});
  });

  it('finds an exercise by part of its name or an alias, and never makes one up', async () => {
    const pulldown = await runCommand(logSets, { exercise: 'pulldown', sets: [{ load: 60, reps: 8 }] });
    expect(pulldown.result).toMatchObject({ ok: true, value: { exercise: 'Underhand Lat Pulldown' } });
    const squat = await runCommand(logSets, { exercise: 'Back Squat', sets: [{ load: 100, reps: 5 }] });
    expect(squat.result).toMatchObject({ ok: false, code: 'not_found' });
    expect(squat.changed).toEqual({});
  });

  it('is ambiguous between two exercises, unless one is in that day’s workout', async () => {
    const sets = [{ load: 20, reps: 10 }];
    const today = await runCommand(logSets, { exercise: 'cable', sets }, SAMPLE_CTX, withExercises());
    expect(today.result).toMatchObject({
      ok: false,
      code: 'ambiguous',
      detail: { candidates: ['Cable Curl', 'Cable Row'] },
    });
    const planned = await runCommand(
      logSets,
      { date: '2026-12-11', exercise: 'cable', sets },
      SAMPLE_CTX,
      withExercises(),
    );
    expect(planned.result).toMatchObject({ ok: true, value: { exercise: 'Cable Curl' } });
  });

  it('refuses input that is not a set', async () => {
    for (const sets of [
      [],
      [{ load: 20, reps: 0 }],
      [{ load: 20, reps: 8.5 }],
      [{ reps: 8 }],
      [{ load: -5, reps: 8 }],
    ]) {
      const { result, changed } = await runCommand(logSets, { exercise: 'Cable Curl', sets });
      expect(result).toMatchObject({ ok: false, code: 'invalid_input' });
      expect(changed).toEqual({});
    }
  });
});

describe('edit_set', () => {
  const at = { date: '2026-12-08', exercise: 'Cable Curl', set: 2 };

  it('writes what Train writes for the same edit', async () => {
    const { result, changed } = await runCommand(editSet, { ...at, load: 17.5, reps: 11 });
    const viaStore = await changedByStore(s =>
      s.updateSet('sam', '2026-12-08', 'Cable Curl', 1, { load: '17.5', reps: '11' }, { load: '15', reps: '10' }),
    );
    expect(changed).toEqual(viaStore);
    expect(result).toMatchObject({
      ok: true,
      value: { set: 2, before: { load: '15', reps: '10' }, after: { load: '17.5', reps: '11' } },
    });
  });

  it('keeps the load exactly as stored when only the reps change, in imperial too', async () => {
    const { result, changed } = await runCommand(editSet, { ...at, reps: 12 }, IMPERIAL);
    expect(changed['athletes/sam/log/2026-12-08.md']).toContain('- Cable Curl: 20x9, 15x12\n');
    expect(result).toMatchObject({
      ok: true,
      value: { before: { load: '33.1' }, after: { load: '33.1', reps: '12' } },
    });
  });

  it('converts a new imperial load to kg', async () => {
    const { changed } = await runCommand(editSet, { ...at, load: 35 }, IMPERIAL);
    expect(changed['athletes/sam/log/2026-12-08.md']).toContain('- Cable Curl: 20x9, 15.88x10\n');
  });

  it('is stale when the set is not the one the person saw', async () => {
    const seen = await runCommand(editSet, { ...at, reps: 12, expected: { load: 15, reps: 10 } });
    expect(seen.result.ok).toBe(true);
    const imperial = await runCommand(editSet, { ...at, reps: 12, expected: { load: 33.1, reps: 10 } }, IMPERIAL);
    expect(imperial.result.ok).toBe(true);
    const changedSince = await runCommand(editSet, { ...at, reps: 12, expected: { load: 15, reps: 9 } });
    expect(changedSince.result).toMatchObject({
      ok: false,
      code: 'stale',
      detail: { path: 'athletes/sam/log/2026-12-08.md' },
    });
    expect(changedSince.changed).toEqual({});
  });

  it('is not_found for a set that is not there, and invalid_input for a bad number', async () => {
    expect((await runCommand(editSet, { ...at, set: 3, reps: 8 })).result).toMatchObject({ code: 'not_found' });
    expect((await runCommand(editSet, { ...at, set: 0, reps: 8 })).result).toMatchObject({ code: 'invalid_input' });
    expect((await runCommand(editSet, { ...at, reps: 0 })).result).toMatchObject({ code: 'invalid_input' });
  });
});

describe('delete_set', () => {
  it('writes what Train writes for the same delete', async () => {
    const input = { date: '2026-12-08', exercise: 'Underhand Lat Pulldown', set: 3, expected: { load: 50, reps: 7 } };
    const { result, changed } = await runCommand(deleteSet, input);
    const viaStore = await changedByStore(s =>
      s.updateSet('sam', '2026-12-08', 'Underhand Lat Pulldown', 2, null, { load: '50', reps: '7' }),
    );
    expect(changed).toEqual(viaStore);
    expect(result).toMatchObject({ ok: true, value: { deleted: { load: '50', reps: '7' } } });
  });

  it('is not_found, stale or invalid_input without writing', async () => {
    const at = { date: '2026-12-08', exercise: 'Cable Curl' };
    for (const [input, code] of [
      [{ ...at, set: 5 }, 'not_found'],
      [{ ...at, exercise: 'Squat', set: 1 }, 'not_found'],
      [{ ...at, set: 1, expected: { load: 25, reps: 9 } }, 'stale'],
      [{ ...at, set: 1, load: 20 }, 'invalid_input'],
    ] as const) {
      const { result, changed } = await runCommand(deleteSet, input);
      expect(result).toMatchObject({ ok: false, code });
      expect(changed).toEqual({});
    }
  });
});

describe('start_session', () => {
  it('writes what Train’s Start writes: the due session, with the last weights', async () => {
    const { result, changed } = await runCommand(startSession, {}, SAMPLE_CTX, nothingPlanned());
    const { planNext } = await import('../active.ts');
    const viaStore = await changedByStore(async store => {
      const plan = planNext(await store.readLogs('sam'), await store.readProgramMd('sam'), '2026-12-12')!;
      await store.createDay('sam', plan.date, plan.text);
    }, nothingPlanned());
    expect(changed).toEqual(viaStore);
    expect(result).toMatchObject({ ok: true, value: { date: '2026-12-12', session: 'Push A' } });
    expect(parseLog(changed['athletes/sam/log/2026-12-12.md']!).session).toBe('Push A');
  });

  it('offers the due session even with a plan dated ahead', async () => {
    const files = nothingPlanned();
    files['athletes/sam/log/2026-12-20.md'] =
      '---\ndate: 2026-12-20\nsession: Pull A\nstatus: planned\n---\n\n## Plan\n- Cable Curl: 20 x 10\n';
    const { result } = await runCommand(startSession, {}, SAMPLE_CTX, files);
    expect(result).toMatchObject({ ok: true, value: { date: '2026-12-12' } });
  });

  it('brings the plan ahead for that session to today (#878)', async () => {
    const files = nothingPlanned();
    files['athletes/sam/log/2026-12-14.md'] =
      '---\ndate: 2026-12-14\nsession: Push A\nstatus: planned\n---\n\n## Plan\n- Cable Curl: 15 x 8\n';
    const { result, changed } = await runCommand(startSession, {}, SAMPLE_CTX, files);
    expect(result).toMatchObject({ ok: true, value: { session: 'Push A', movedFrom: '2026-12-14' } });
    expect(parseLog(changed['athletes/sam/log/2026-12-12.md']!).plan).toHaveLength(1);
    expect(Object.keys(changed)).toContain('athletes/sam/log/2026-12-14.md');
  });

  it('is already_exists when that day or an earlier unfinished one has a workout', async () => {
    const open = await runCommand(startSession, {});
    expect(open.result).toMatchObject({ ok: false, code: 'already_exists', detail: { path: DAY } });
    const sameDay = await runCommand(startSession, { date: '2026-12-11' });
    expect(sameDay.result).toMatchObject({ ok: false, code: 'already_exists', detail: { path: DAY } });
    expect(open.changed).toEqual({});
  });

  it('starts a new day when the earlier one was left half done, and leaves that day as logged (#762)', async () => {
    const files = sampleFiles();
    files[DAY] += '\n## Actual\n- Underhand Lat Pulldown: 62.5 x 8\n';
    const { result, changed } = await runCommand(startSession, {}, SAMPLE_CTX, files);
    expect(result).toMatchObject({ ok: true, value: { date: '2026-12-12', session: 'Push A' } }); // the half Pull A did not advance the rotation
    expect(Object.keys(changed)).toEqual(['athletes/sam/log/2026-12-12.md']); // 12-11 is not touched
  });

  it('keeps a workout running past midnight: before 05:00 yesterday is still open', async () => {
    const files = sampleFiles();
    files[DAY] += '\n## Actual\n- Underhand Lat Pulldown: 62.5 x 8\n';
    const early = await runCommand(startSession, {}, { ...SAMPLE_CTX, hour: 0 }, files);
    expect(early.result).toMatchObject({ ok: false, code: 'already_exists', detail: { path: DAY } });
    expect(early.changed).toEqual({});
  });

  it('is not_found with no split, and invalid_input for a bad date', async () => {
    const files = nothingPlanned();
    delete files['athletes/sam/program.md'];
    expect((await runCommand(startSession, {}, SAMPLE_CTX, files)).result).toMatchObject({ code: 'not_found' });
    expect((await runCommand(startSession, { date: '12/12' })).result).toMatchObject({ code: 'invalid_input' });
  });
});

describe('swap_session', () => {
  it('writes what Train’s “Do a different session” writes, leaving the rotation alone', async () => {
    const { result, changed } = await runCommand(swapSession, { date: '2026-12-11', session: 'push' });
    const { planText } = await import('../active.ts');
    const { parseProgram } = await import('../program.ts');
    const viaStore = await changedByStore(async store => {
      const push = parseProgram((await store.readProgramMd('sam'))!).sessions.find(s => s.name === 'Push A')!;
      await store.replaceDay('sam', '2026-12-11', planText(push, await store.readLogs('sam'), '2026-12-11'));
    });
    expect(changed).toEqual(viaStore);
    expect(Object.keys(changed)).toEqual([DAY]);
    expect(result).toMatchObject({ ok: true, value: { session: 'Push A', was: 'Pull A' } });
  });

  it('is already_exists once a set is logged that day', async () => {
    const seed = { ...sampleFiles(), [DAY]: `${sampleFiles()[DAY]}\n## Actual\n- Cable Curl: 20x10\n` };
    const { result, changed } = await runCommand(
      swapSession,
      { date: '2026-12-11', session: 'Push A' },
      SAMPLE_CTX,
      seed,
    );
    expect(result).toMatchObject({ ok: false, code: 'already_exists', detail: { path: DAY } });
    expect(changed).toEqual({});
  });

  it('is not_found with the split’s sessions for an unknown one, ambiguous for an unclear one', async () => {
    const legs = await runCommand(swapSession, { session: 'Legs' });
    expect(legs.result).toMatchObject({ ok: false, code: 'not_found', detail: { candidates: ['Pull A', 'Push A'] } });
    const a = await runCommand(swapSession, { session: 'a' });
    expect(a.result).toMatchObject({ ok: false, code: 'ambiguous', detail: { candidates: ['Pull A', 'Push A'] } });
    expect((await runCommand(swapSession, { session: '' })).result).toMatchObject({ code: 'invalid_input' });
  });
});

describe('resolveName', () => {
  const known = new Map([
    ['bench press', 'Bench Press'],
    ['bench', 'Bench Press'],
    ['incline bench press', 'Incline Bench Press'],
  ]);
  it('takes an exact spelling first, then a unique partial match', () => {
    expect(resolveName(' Bench ', known)).toEqual({ ok: true, name: 'Bench Press' });
    expect(resolveName('incline', known)).toEqual({ ok: true, name: 'Incline Bench Press' });
    expect(resolveName('press', known)).toMatchObject({ code: 'ambiguous' });
    expect(resolveName('press', known, ['Incline Bench Press'])).toEqual({ ok: true, name: 'Incline Bench Press' });
    expect(resolveName('row', known)).toMatchObject({ code: 'not_found' });
  });
});

describe('firstWithSetsLeft', () => {
  it('is null with no plan', () => {
    expect(firstWithSetsLeft(undefined)).toBeNull();
    expect(firstWithSetsLeft(parseLog('## Actual\n- Row: 80x8\n'))).toBeNull();
  });
});
