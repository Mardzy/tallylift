import { describe, expect, it } from 'vitest';
import { z } from 'zod';
import { createCommandRunner, type CommandContext } from '../../commands/index.ts';
import { SAMPLE_CTX, sampleFiles } from '../../commands/test-helpers.ts';
import { setProfile, EMPTY_PROFILE } from '../../profile.ts';
import { memoryFs } from '../../store/memory-fs.ts';
import type { ExerciseNames } from '../../types.ts';
import { AGENT_TOOLS, createToolRegistry } from './registry.ts';
import {
  callRead,
  exerciseHistory,
  getDay,
  getProfile,
  getReview,
  getSplit,
  getToday,
  isReadTool,
  listDays,
  listSplits,
  READ_TOOLS,
  readTool,
  searchExercises,
  setOut,
  suggestNextSession,
  type ReadTool,
} from './read.ts';

const LOG = 'athletes/sam/log';
const IMPERIAL: CommandContext = { ...SAMPLE_CTX, units: 'imperial' };
/** 11 Dec's planned Pull A, every set logged. */
const DONE_11 = `---
date: 2026-12-11
session: Pull A
status: done
---

## Plan
- Underhand Lat Pulldown: 62.5 x 8+, 50 x 10, 50 x AMRAP
- Cable Curl: 20 x 10, 15 x 10

## Actual
- Underhand Lat Pulldown: 62.5x8, 50x10, 50x7
- Cable Curl: 20x10, 15x10
`;

/** A store over an in-memory copy of `seed` (sample-data/ by default) and the files "on disk". */
function setup(seed: Record<string, string> = sampleFiles(), names: ExerciseNames = {}) {
  const fs = memoryFs(seed);
  return { fs, store: createCommandRunner(fs, names).store };
}

/** Call a tool on `seed`; the value it read, or the test fails with the outcome. */
async function read(tool: ReadTool, input: unknown = {}, seed?: Record<string, string>, ctx = SAMPLE_CTX) {
  const outcome = await callRead(tool, setup(seed).store, ctx, input);
  if (outcome.status !== 'read') throw new Error(`${tool.definition.name}: ${JSON.stringify(outcome)}`);
  return outcome.value;
}

/** The value at `path` inside a read result, for one assertion. */
function at(value: unknown, ...path: (string | number)[]): unknown {
  return path.reduce<unknown>((v, k) => (v as Record<string | number, unknown> | undefined)?.[k], value);
}

/** One valid call per tool on sample-data/. */
const CALLS: [ReadTool, unknown][] = [
  [getToday, {}],
  [getDay, { date: '2026-12-04' }],
  [listDays, {}],
  [exerciseHistory, { exercise: 'Cable Curl' }],
  [searchExercises, { query: 'curl' }],
  [getSplit, {}],
  [listSplits, {}],
  [getProfile, {}],
  [getReview, {}],
  [suggestNextSession, {}],
];

describe('read tools', () => {
  it('are all registered, as read tools', () => {
    const registry = createToolRegistry(AGENT_TOOLS);
    expect(CALLS.map(([t]) => t)).toEqual(READ_TOOLS);
    for (const tool of READ_TOOLS) {
      expect(registry.get(tool.definition.name)).toBe(tool);
      expect(isReadTool(tool)).toBe(true);
    }
    expect(AGENT_TOOLS.filter(isReadTool)).toEqual(READ_TOOLS);
  });

  it.each(READ_TOOLS.map(t => [t.definition.name, t] as const))(
    '%s refuses input it does not know',
    async (_, tool) => {
      const outcome = await callRead(tool, setup().store, SAMPLE_CTX, { nope: 1 });
      expect(outcome).toMatchObject({ status: 'failed', code: 'invalid_input' });
    },
  );

  it('refuses a wrong type, a bad date and a limit out of range', async () => {
    const { store } = setup();
    for (const [tool, input] of [
      [getDay, { date: '11/12/2026' }],
      [listDays, { limit: 0 }],
      [listDays, { limit: 51 }],
      [exerciseHistory, { exercise: '  ' }],
      [searchExercises, { query: 3 }],
    ] as const) {
      expect(await callRead(tool, store, SAMPLE_CTX, input)).toMatchObject({ code: 'invalid_input' });
    }
  });

  it.each(CALLS.map(([t, input]) => [t.definition.name, t, input] as const))(
    '%s writes nothing and stays under 8 KB on the sample data',
    async (_, tool, input) => {
      const seed = sampleFiles();
      const { fs, store } = setup(seed);
      for (const ctx of [SAMPLE_CTX, IMPERIAL]) {
        const outcome = await callRead(tool, store, ctx, input);
        expect(outcome.status).toBe('read');
        expect(JSON.stringify(outcome).length).toBeLessThan(8 * 1024);
      }
      expect(fs.files).toEqual(seed);
    },
  );

  it('answers on an empty folder', async () => {
    const empty = async (tool: ReadTool, input: unknown = {}) => callRead(tool, setup({}).store, SAMPLE_CTX, input);
    expect(await empty(getToday)).toEqual({ status: 'read', value: { state: 'none', reason: 'no_split' } });
    expect(await empty(getDay, { date: '2026-12-04' })).toEqual({ status: 'failed', code: 'not_found' });
    expect(await empty(listDays)).toEqual({ status: 'read', value: { days: [], more: false } });
    expect(await empty(exerciseHistory, { exercise: 'curl' })).toMatchObject({ code: 'not_found' });
    expect(await empty(searchExercises, { query: 'curl' })).toEqual({
      status: 'read',
      value: { exercises: [], more: false },
    });
    expect(await empty(getSplit)).toMatchObject({ code: 'not_found', detail: { candidates: [] } });
    expect(await empty(listSplits)).toEqual({ status: 'read', value: { splits: [], more: false } });
    expect(await empty(getProfile)).toMatchObject({
      value: { age: null, height: null, goals: [], bodyweight: { entries: [] }, measurements: { entries: [] } },
    });
    expect(await empty(getReview)).toEqual({ status: 'failed', code: 'not_found', detail: { candidates: [] } });
    expect(await empty(suggestNextSession)).toEqual({
      status: 'read',
      value: { suggestion: null, reason: 'no_split' },
    });
  });

  it('comes back crashed when reading throws', async () => {
    const broken = readTool('broken', 'Test only.', z.strictObject({}), () => Promise.reject(new Error('disk')));
    expect(await callRead(broken, setup().store, SAMPLE_CTX, {})).toEqual({ status: 'failed', code: 'crashed' });
  });
});

describe('setOut', () => {
  it('labels loads in the person’s units and keeps planned reps as text', () => {
    expect(setOut({ load: '60', reps: '9' }, 'metric')).toEqual({ load: 60, unit: 'kg', reps: 9 });
    expect(setOut({ load: '60', reps: '9+' }, 'imperial')).toEqual({ load: 132.3, unit: 'lb', reps: '9+' });
    expect(setOut({ load: 'BW', reps: '12' }, 'metric')).toEqual({ bodyweight: true, reps: 12 });
    expect(setOut({ load: 'BW+10', reps: '8' }, 'metric')).toEqual({ bodyweight: true, load: 10, unit: 'kg', reps: 8 });
    expect(setOut({ load: 'BW-20', reps: 'AMRAP' }, 'metric')).toMatchObject({ load: -20, reps: 'AMRAP' });
    expect(setOut({ load: '60-65', reps: '8' }, 'metric')).toEqual({ loadRange: [60, 65], unit: 'kg', reps: 8 });
    expect(setOut({ load: '60-65', reps: '8' }, 'imperial')).toEqual({
      loadRange: [132.3, 143.3],
      unit: 'lb',
      reps: 8,
    });
    expect(setOut({ load: 'heavy', reps: '5' }, 'metric')).toEqual({ loadText: 'heavy', reps: 5 });
  });
});

describe('get_today', () => {
  it('shows the planned day and its first exercise', async () => {
    const value = await read(getToday);
    expect(value).toMatchObject({ state: 'planned', current: 'Underhand Lat Pulldown', day: { date: '2026-12-11' } });
  });

  it('moves current on as sets are logged', async () => {
    const seed = sampleFiles();
    seed[`${LOG}/2026-12-11.md`] = DONE_11.replace('status: done', 'status: planned').replace(
      /- Cable Curl: 20x10, 15x10\n/,
      '- Cable Curl: 20x10\n',
    );
    const onTheDay = { ...SAMPLE_CTX, today: '2026-12-11' };
    expect(await read(getToday, {}, seed, onTheDay)).toMatchObject({ state: 'in_progress', current: 'Cable Curl' });
    // The next day it is left behind (#762): the assistant is offered a new day, not the old one to log on.
    expect(at(await read(getToday, {}, seed), 'state')).toBe('next');
    // Just past midnight (00:05) the workout is still the one in progress; from 05:00 it is left behind.
    const after = (hour: number) => ({ ...SAMPLE_CTX, today: '2026-12-12', hour });
    expect(await read(getToday, {}, seed, after(0))).toMatchObject({ state: 'in_progress', current: 'Cable Curl' });
    expect(at(await read(getToday, {}, seed, after(5)), 'state')).toBe('next');
  });

  it('suggests the next session with a plan dated ahead, which is not the active day', async () => {
    const seed = {
      ...sampleFiles(),
      [`${LOG}/2026-12-11.md`]: DONE_11,
      [`${LOG}/2026-12-20.md`]:
        '---\ndate: 2026-12-20\nsession: Pull A\nstatus: planned\n---\n\n## Plan\n- Cable Curl: 20 x 10\n',
    };
    const value = await read(getToday, {}, seed);
    expect(at(value, 'state')).toBe('next');
    expect(at(value, 'suggestion')).toMatchObject({ date: '2026-12-12', session: 'Push A' });
  });

  it('suggests the next session once the last day is finished', async () => {
    const seed = { ...sampleFiles(), [`${LOG}/2026-12-11.md`]: DONE_11 };
    const value = await read(getToday, {}, seed);
    expect(at(value, 'state')).toBe('next');
    expect(at(value, 'suggestion')).toMatchObject({ date: '2026-12-12', session: 'Push A' });
    expect(at(value, 'suggestion', 'exercises')).toMatchObject([
      { exercise: 'Technogym Chest Fly' },
      { exercise: 'V-Bar Pressdown' },
    ]);
    // Finished today: still today's day, done.
    expect(await read(getToday, {}, seed, { ...SAMPLE_CTX, today: '2026-12-11' })).toMatchObject({
      state: 'done',
      current: null,
    });
  });
});

describe('get_day and list_days', () => {
  it('returns a day planned and done, set by set', async () => {
    const value = await read(getDay, { date: '2026-12-04' });
    expect(value).toMatchObject({ date: '2026-12-04', session: 'Pull A', status: 'done', complete: true });
    expect(at(value, 'exercises', 0)).toEqual({
      exercise: 'Underhand Lat Pulldown',
      planned: [
        { load: 60, unit: 'kg', reps: '9+' },
        { load: 50, unit: 'kg', reps: 10 },
        { load: 50, unit: 'kg', reps: 'AMRAP' },
      ],
      done: [
        { load: 60, unit: 'kg', reps: 9 },
        { load: 50, unit: 'kg', reps: 10 },
        { load: 50, unit: 'kg', reps: 6 },
      ],
    });
  });

  it('converts to imperial, labelled', async () => {
    const value = await read(getDay, { date: '2026-12-04' }, undefined, IMPERIAL);
    expect(at(value, 'exercises', 1, 'done')).toEqual([
      { load: 44.1, unit: 'lb', reps: 8 },
      { load: 33.1, unit: 'lb', reps: 9 },
    ]);
  });

  it('lists days newest first, within the range, capped with more', async () => {
    expect(at(await read(listDays), 'days')).toMatchObject([
      { date: '2026-12-11' },
      { date: '2026-12-08' },
      { date: '2026-12-04' },
    ]);
    const first = await read(listDays, { limit: 2 });
    expect(at(first, 'days')).toMatchObject([{ date: '2026-12-11' }, { date: '2026-12-08' }]);
    expect(at(first, 'more')).toBe(true);
    const range = await read(listDays, { from: '2026-12-05', to: '2026-12-10' });
    expect(range).toEqual({
      days: [
        {
          date: '2026-12-08',
          session: 'Pull A',
          status: 'done',
          complete: true,
          exercises: ['Underhand Lat Pulldown', 'Cable Curl'],
          sets: 5,
        },
      ],
      more: false,
    });
  });

  it('caps a long history at 20 by default', async () => {
    const seed = sampleFiles();
    for (let d = 1; d <= 28; d++) {
      const date = `2026-11-${String(d).padStart(2, '0')}`;
      seed[`${LOG}/${date}.md`] =
        `---\ndate: ${date}\nsession: Pull A\nstatus: done\n---\n\n## Actual\n- Cable Curl: 20x10\n`;
    }
    const days = await read(listDays, {}, seed);
    expect(at(days, 'days')).toHaveLength(20);
    expect(at(days, 'more')).toBe(true);
    expect(JSON.stringify(days).length).toBeLessThan(8 * 1024);
    const history = await read(exerciseHistory, { exercise: 'Cable Curl', limit: 50 }, seed);
    expect(at(history, 'days')).toHaveLength(30);
    expect(at(history, 'more')).toBe(false);
  });
});

describe('exercise_history and search_exercises', () => {
  it('returns every day an exercise was logged, newest first', async () => {
    const value = await read(exerciseHistory, { exercise: 'curl' });
    expect(value).toEqual({
      exercise: 'Cable Curl',
      days: [
        {
          date: '2026-12-08',
          session: 'Pull A',
          sets: [
            { load: 20, unit: 'kg', reps: 9 },
            { load: 15, unit: 'kg', reps: 10 },
          ],
        },
        {
          date: '2026-12-04',
          session: 'Pull A',
          sets: [
            { load: 20, unit: 'kg', reps: 8 },
            { load: 15, unit: 'kg', reps: 9 },
          ],
        },
      ],
      more: false,
    });
  });

  it('finds lines written under an alias, and takes an alias as the name', async () => {
    const seed = {
      ...sampleFiles(),
      [`${LOG}/2026-12-01.md`]:
        '---\ndate: 2026-12-01\nsession: Pull A\nstatus: done\n---\n\n## Actual\n- pulldown: 55x8\n',
    };
    const names: ExerciseNames = {
      'Underhand Lat Pulldown': { name: 'Underhand Lat Pulldown', kit: 'cable', side: '', aliases: ['ULP'] },
    };
    const outcome = await callRead(exerciseHistory, setup(seed, names).store, SAMPLE_CTX, { exercise: 'ulp' });
    expect(outcome.status).toBe('read');
    const value = (outcome as { value: { exercise: string; days: { date: string; sets: unknown[] }[] } }).value;
    expect(value.exercise).toBe('Underhand Lat Pulldown');
    expect(value.days.map(d => d.date)).toEqual(['2026-12-08', '2026-12-04', '2026-12-01']);
    expect(value.days[2]!.sets).toEqual([{ load: 55, unit: 'kg', reps: 8 }]);
  });

  it('says which exercises a vague name could be', async () => {
    const outcome = await callRead(exerciseHistory, setup().store, SAMPLE_CTX, { exercise: 'squat' });
    expect(outcome).toEqual({ status: 'failed', code: 'not_found', detail: { candidates: [] } });
  });

  it('searches the exercise list and the names in use, capped', async () => {
    const names: ExerciseNames = {
      'Cable Curl': { name: 'Cable Curl', kit: 'flat bar', side: '', primaryMuscles: ['biceps'], equipment: 'cable' },
      'Hammer Curl': { name: 'Hammer Curl', kit: '', side: '', primaryMuscles: ['biceps'], archived: true },
    };
    const { store } = setup(sampleFiles(), names);
    const biceps = await callRead(searchExercises, store, SAMPLE_CTX, { query: 'Biceps' });
    expect(biceps).toEqual({
      status: 'read',
      value: {
        exercises: [
          { exercise: 'Cable Curl', name: 'Cable Curl', kit: 'flat bar', equipment: 'cable', muscles: ['biceps'] },
          { exercise: 'Hammer Curl', name: 'Hammer Curl', muscles: ['biceps'], archived: true },
        ],
        more: false,
      },
    });
    const inUse = await callRead(searchExercises, store, SAMPLE_CTX, { query: 'pressdown' });
    expect(inUse).toMatchObject({ value: { exercises: [{ exercise: 'V-Bar Pressdown' }] } });
    expect(await callRead(searchExercises, store, SAMPLE_CTX, { query: 'curl', limit: 1 })).toMatchObject({
      value: { more: true },
    });
  });
});

describe('splits', () => {
  const seed = () => ({
    ...sampleFiles(),
    'athletes/sam/splits/old.md': '# Program: Old full body\n\n## Meta\n- rotation: Full\n\n## Sessions\n\n### Full\n',
  });

  it('returns the active split with the session next up', async () => {
    const value = await read(getSplit, {}, seed());
    expect(value).toMatchObject({
      split: 'program.md',
      title: "Sam's pull and push split",
      status: 'active',
      active: true,
      rotation: ['Pull A', 'Push A'],
      nextUp: 'Push A',
    });
    expect(at(value, 'sessions', 0)).toEqual({
      name: 'Pull A',
      exercises: [
        { exercise: 'Underhand Lat Pulldown', sets: '3 x 6–10', rpe: '10', notes: 'Set 3 after 30 s rest' },
        { exercise: 'Cable Curl', sets: '2 x 8–10', rpe: '9', notes: 'Flat bar' },
      ],
    });
  });

  it('returns a saved split by title, and lists every split', async () => {
    expect(await read(getSplit, { split: 'old full body' }, seed())).toMatchObject({
      split: 'old.md',
      active: false,
      nextUp: null,
      sessions: [{ name: 'Full', exercises: [] }],
    });
    expect(await read(listSplits, {}, seed())).toEqual({
      splits: [
        {
          split: 'program.md',
          title: "Sam's pull and push split",
          status: 'active',
          active: true,
          sessions: ['Pull A', 'Push A'],
        },
        { split: 'old.md', title: 'Old full body', status: 'active', active: false, sessions: ['Full'] },
      ],
      more: false,
    });
    expect(await read(listSplits, { limit: 1 }, seed())).toMatchObject({
      splits: [{ split: 'program.md' }],
      more: true,
    });
    const missing = await callRead(getSplit, setup(seed()).store, SAMPLE_CTX, { split: 'legs' });
    expect(missing).toMatchObject({ code: 'not_found', detail: { candidates: ['program.md', 'old.md'] } });
  });
});

describe('get_profile', () => {
  const seed = () => ({
    ...sampleFiles(),
    'athletes/sam/profile.md': setProfile(null, {
      ...EMPTY_PROFILE,
      birthDate: '1990-12-20',
      heightCm: 180,
      goals: ['Bench 100'],
      weights: [
        { date: '2026-12-10', kg: 82.4 },
        { date: '2026-12-03', kg: 83 },
      ],
      measurements: [{ date: '2026-12-10', waist: 86, armLeft: 38 }],
    }),
  });

  it('returns details and entries in the person’s units', async () => {
    expect(await read(getProfile, {}, seed())).toEqual({
      age: 35,
      birthDate: '1990-12-20',
      height: { value: 180, unit: 'cm' },
      goals: ['Bench 100'],
      bodyweight: {
        entries: [
          { date: '2026-12-10', value: 82.4, unit: 'kg' },
          { date: '2026-12-03', value: 83, unit: 'kg' },
        ],
        more: false,
      },
      measurements: {
        unit: 'cm',
        entries: [
          {
            date: '2026-12-10',
            values: [
              { name: 'waist', value: 86 },
              { name: 'armLeft', value: 38 },
            ],
          },
        ],
        more: false,
      },
    });
  });

  it('converts to imperial and caps entries', async () => {
    const value = await read(getProfile, { limit: 1 }, seed(), IMPERIAL);
    expect(at(value, 'height')).toEqual({ value: 70.9, unit: 'in' });
    expect(at(value, 'bodyweight')).toEqual({
      entries: [{ date: '2026-12-10', value: 181.7, unit: 'lb' }],
      more: true,
    });
    expect(at(value, 'measurements', 'unit')).toBe('in');
    expect(at(value, 'measurements', 'entries', 0, 'values', 0)).toEqual({ name: 'waist', value: 33.9 });
  });
});

describe('lookups keyed by what the model sends', () => {
  it('never find what every object inherits', async () => {
    const { store } = setup();
    for (const id of ['__proto__', 'constructor', 'toString', 'hasOwnProperty']) {
      expect(await callRead(getReview, store, SAMPLE_CTX, { id })).toEqual({
        status: 'failed',
        code: 'not_found',
        detail: { candidates: ['2026-W50'] },
      });
    }
    expect(await callRead(getDay, store, SAMPLE_CTX, { date: '2026-12-31' })).toEqual({
      status: 'failed',
      code: 'not_found',
    });
  });

  it('refuse a blank query, split or review id', async () => {
    const { store } = setup();
    for (const [tool, input] of [
      [searchExercises, { query: '   ' }],
      [getSplit, { split: ' ' }],
      [getReview, { id: '' }],
      [exerciseHistory, { exercise: '' }],
    ] as const) {
      expect(await callRead(tool, store, SAMPLE_CTX, input)).toMatchObject({ code: 'invalid_input' });
    }
  });
});

describe('get_review caps', () => {
  it('caps the id list, analysis and proposals and says when it cut', async () => {
    const seed: Record<string, string> = sampleFiles();
    const review = seed['athletes/sam/reviews/2026-W50.md']!;
    for (let w = 1; w <= 25; w++) seed[`athletes/sam/reviews/2026-W${String(w).padStart(2, '0')}.md`] = review;
    const value = await read(getReview, {}, seed);
    expect(at(value, 'id')).toBe('2026-W50');
    expect(at(value, 'reviews')).toHaveLength(20);
    expect(at(value, 'reviewsMore')).toBe(true);
    expect(at(value, 'analysisMore')).toBe(false);
    expect(at(value, 'proposalsMore')).toBe(false);
    expect(JSON.stringify(value).length).toBeLessThan(8 * 1024);
  });

  it('cuts a long analysis', async () => {
    const seed: Record<string, string> = sampleFiles();
    const bullets = Array.from({ length: 60 }, (_, i) => `- Note ${i}`).join('\n');
    seed['athletes/sam/reviews/2026-W50.md'] = seed['athletes/sam/reviews/2026-W50.md']!.replace(
      '## Analysis\n',
      `## Analysis\n${bullets}\n\n`,
    );
    const value = await read(getReview, {}, seed);
    expect(at(value, 'analysis')).toHaveLength(50);
    expect(at(value, 'analysisMore')).toBe(true);
  });
});

describe('get_review and suggest_next_session', () => {
  it('returns the newest review, or one by id', async () => {
    const value = await read(getReview);
    expect(value).toMatchObject({ id: '2026-W50', from: '2026-12-01', to: '2026-12-10', reviews: ['2026-W50'] });
    expect(at(value, 'proposals', 0)).toMatchObject({ kind: 'point', decision: 'applied 2026-12-10' });
    expect(at(value, 'reportCut')).toBe(false);
    const missing = await callRead(getReview, setup().store, SAMPLE_CTX, { id: '2026-W01' });
    expect(missing).toEqual({ status: 'failed', code: 'not_found', detail: { candidates: ['2026-W50'] } });
  });

  it('suggests nothing while a day is on, then the split’s next session', async () => {
    expect(await read(suggestNextSession)).toEqual({ suggestion: null, reason: 'day_active' });
    const seed: Record<string, string> = { ...sampleFiles(), [`${LOG}/2026-12-11.md`]: DONE_11 };
    const value = await read(suggestNextSession, {}, seed, IMPERIAL);
    expect(at(value, 'suggestion')).toMatchObject({ date: '2026-12-12', session: 'Push A', status: 'planned' });
    expect(at(value, 'suggestion', 'exercises', 0, 'planned', 0)).toMatchObject({ unit: 'lb' });
    const paused = {
      ...seed,
      'athletes/sam/program.md': seed['athletes/sam/program.md']!.replace('## Meta\n', '## Meta\n- status: paused\n'),
    };
    expect(await read(suggestNextSession, {}, paused)).toEqual({ suggestion: null, reason: 'split_not_active' });
  });
});
