import { describe, expect, it } from 'vitest';
import {
  moveSession as moveSessionMd,
  parseProgram,
  setRotation as setRotationMd,
  removeSession,
  setSession,
  setSplitInfo,
} from '../program.ts';
import { createFsStore } from '../store/fs-store.ts';
import { memoryFs } from '../store/memory-fs.ts';
import { planToLog, planToProgram, type Plan } from '../templates.ts';
import type { ExerciseNames } from '../types.ts';
import { createCommandRunner, type Command, type CommandContext, type CommandInput } from './define.ts';
import {
  activateSplit,
  createSplit,
  deleteSession,
  deleteSplit,
  duplicateSplit,
  MAX_CANDIDATES,
  moveSession,
  pauseSplit,
  renameSplit,
  resolveName,
  setRotation,
  upsertSession,
} from './splits.ts';
import { diffFiles, SAMPLE_CTX, sampleFiles } from './test-helpers.ts';

const PROGRAM = 'athletes/sam/program.md';
const SAVED = 'athletes/sam/splits/old.md';
const TODAY_LOG = `athletes/sam/log/${SAMPLE_CTX.today}.md`;
const OLD_SPLIT = '# Program: Old upper lower\n\n## Meta\n- rotation: Upper → Lower\n- status: paused\n\n## Sessions\n';

/** A small exercise list, as the app's catalog plus app-made exercises would give it. */
const CATALOG: ExerciseNames = {
  'Barbell Squat': { name: 'Barbell Squat', kit: 'barbell', side: '', aliases: ['back squat'] },
  'Romanian Deadlift': { name: 'Romanian Deadlift', kit: 'barbell', side: '' },
  'Cable Curl': { name: 'Cable Curl', kit: 'cable', side: '' },
  'Old Machine Row': { name: 'Old Machine Row', kit: 'machine', side: '', archived: true },
};

/** sample-data/ plus a saved split. */
const seedFiles = (): Record<string, string> => ({ ...sampleFiles(), [SAVED]: OLD_SPLIT });

async function run<S extends CommandInput, T>(
  command: Command<S, T>,
  input: unknown,
  { ctx = SAMPLE_CTX, seed = seedFiles() }: { ctx?: CommandContext; seed?: Record<string, string> } = {},
) {
  const fs = memoryFs(seed);
  const result = await createCommandRunner(fs, CATALOG).run(command, ctx, input);
  return { result, changed: diffFiles(seed, fs.files) };
}

/** What the screen writes for the same change: its own store call on a fresh copy of the same files. */
async function screen(
  act: (store: ReturnType<typeof createFsStore>, athlete: string) => Promise<unknown>,
  seed: Record<string, string> = seedFiles(),
) {
  const fs = memoryFs(seed);
  await act(createFsStore(fs, CATALOG), 'sam');
  return diffFiles(seed, fs.files);
}

const program = (seed = seedFiles()) => parseProgram(seed[PROGRAM]!);
const slot = (exercise: string, sets = 3, min = 8, max = 12) => ({ exercise, sets, reps: { min, max } });

describe('resolveName', () => {
  const options = [
    { value: 'Pull A', names: ['Pull A'] },
    { value: 'Push A', names: ['Push A', 'chest day'] },
  ];

  it('resolves an exact name or alias in any case, ignoring outer spaces', () => {
    expect(resolveName(' pull a ', options)).toEqual({ ok: true, value: 'Pull A' });
    expect(resolveName('Chest Day', options)).toEqual({ ok: true, value: 'Push A' });
  });

  it('never picks a near miss: not_found with the names that contain it', () => {
    expect(resolveName('pull', options)).toEqual({ ok: false, code: 'not_found', detail: { candidates: ['Pull A'] } });
    expect(resolveName('Legs', options)).toEqual({
      ok: false,
      code: 'not_found',
      detail: { candidates: ['Pull A', 'Push A'] },
    });
  });

  it('lists no candidates when nothing is close and there are too many to list', () => {
    const many = Array.from({ length: MAX_CANDIDATES + 1 }, (_, i) => ({ value: `S${i}`, names: [`S${i}`] }));
    expect(resolveName('Legs', many)).toEqual({ ok: false, code: 'not_found', detail: { candidates: [] } });
  });

  it('never matches a blank name or a blank query, and never lists a blank name as close', () => {
    const untitled = [...options, { value: 'a.md', names: ['', 'a.md'] }];
    expect(resolveName('   ', untitled)).toMatchObject({ ok: false, code: 'not_found' });
    expect(resolveName('nope', untitled)).toEqual({
      ok: false,
      code: 'not_found',
      detail: { candidates: ['Pull A', 'Push A', 'a.md'] },
    });
  });

  it('is ambiguous when one name points at two things', () => {
    const two = [...options, { value: 'Push B', names: ['Push B', 'chest day'] }];
    expect(resolveName('chest day', two)).toEqual({
      ok: false,
      code: 'ambiguous',
      detail: { candidates: ['Push A', 'Push B'] },
    });
  });
});

describe('upsert_session', () => {
  it('adds a session, its exercises resolved by alias, as the screen writes it', async () => {
    const { result, changed } = await run(upsertSession, {
      name: 'Legs',
      exercises: [slot('back squat', 3, 6, 10), slot('romanian deadlift', 2, 10, 10)],
    });
    expect(result).toMatchObject({ ok: true, value: { session: 'Legs', added: true } });
    const next = {
      name: 'Legs',
      description: '',
      extra: '',
      sections: [
        {
          name: '',
          slots: [
            { exercise: 'Barbell Squat', sets: '3 x 6–10', rpe: '', notes: '' },
            { exercise: 'Romanian Deadlift', sets: '2 x 10', rpe: '', notes: '' },
          ],
        },
      ],
    };
    expect(changed).toEqual(await screen((s, a) => s.updateProgram(a, md => setSession(md, null, next))));
    expect(program({ ...seedFiles(), ...(changed as Record<string, string>) }).rotation).toEqual(['Pull A', 'Push A']);
  });

  it('renames a session and keeps its exercises, as the session form does', async () => {
    const { result, changed } = await run(upsertSession, { session: 'pull a', name: 'Pull B' });
    expect(result).toMatchObject({ ok: true, value: { session: 'Pull B', added: false } });
    const existing = program().sessions[0]!;
    expect(changed).toEqual(
      await screen(async (s, a) => {
        await s.updateProgram(a, md => setSession(md, 'Pull A', { ...existing, name: 'Pull B', description: '' }));
        await s.renameSessionInLogs(a, 'Pull A', 'Pull B');
      }),
    );
  });

  it('says when a renamed session was in the rotation, which follows the new name', async () => {
    expect((await run(upsertSession, { session: 'Push A', name: 'Push B' })).result).toMatchObject({
      ok: true,
      value: { inRotation: true },
    });
    const { changed } = await run(upsertSession, { session: 'Push A', name: 'Push B' });
    expect(parseProgram(changed[PROGRAM]!).rotation).toContain('Push B');
    expect(parseProgram(changed[PROGRAM]!).rotation).not.toContain('Push A');
    expect((await run(upsertSession, { session: 'Push A', name: 'Push A' })).result).toMatchObject({
      ok: true,
      value: { inRotation: false },
    });
  });

  it('keeps the sets text as written when the new sets and reps say the same', async () => {
    const seed = seedFiles();
    seed[PROGRAM] = seed[PROGRAM]!.replace('| 3 x 6–10 |', '| 3 x 6-10 |');
    const { result, changed } = await run(
      upsertSession,
      {
        session: 'Pull A',
        name: 'Pull A',
        exercises: [
          { ...slot('Underhand Lat Pulldown', 3, 6, 10), rpe: '10', notes: 'Set 3 after 30 s rest' },
          { ...slot('Cable Curl', 2, 8, 10), rpe: '9', notes: 'Flat bar' },
        ],
      },
      { seed },
    );
    expect(result.ok).toBe(true);
    expect(changed).toEqual({});
  });

  it('replaces the exercises, grouped by section, with RPE and notes', async () => {
    const { result, changed } = await run(upsertSession, {
      session: 'Push A',
      name: 'Push A',
      exercises: [
        { ...slot('cable curl', 2), section: 'Warm-up', notes: 'light' },
        { ...slot('Barbell Squat', 3, 5, 5), rpe: '8', section: 'Main' },
        { ...slot('Romanian Deadlift'), section: 'Main' },
      ],
    });
    expect(result.ok).toBe(true);
    expect(parseProgram(changed[PROGRAM]!).sessions[1]!.sections).toEqual([
      { name: 'Warm-up', slots: [{ exercise: 'Cable Curl', sets: '2 x 8–12', rpe: '', notes: 'light' }] },
      {
        name: 'Main',
        slots: [
          { exercise: 'Barbell Squat', sets: '3 x 5', rpe: '8', notes: '' },
          { exercise: 'Romanian Deadlift', sets: '3 x 8–12', rpe: '', notes: '' },
        ],
      },
    ]);
  });

  it('accepts an exercise the split or the logs already use', async () => {
    const { result } = await run(upsertSession, { name: 'Arms', exercises: [slot('v-bar pressdown')] });
    expect(result.ok).toBe(true);
  });

  it('is not_found for an unknown session, with the sessions as candidates', async () => {
    const { result, changed } = await run(upsertSession, { session: 'Legs', name: 'Legs' });
    expect(result).toMatchObject({ ok: false, code: 'not_found', detail: { candidates: ['Pull A', 'Push A'] } });
    expect(changed).toEqual({});
  });

  it('is not_found for an unknown or archived exercise, naming which one', async () => {
    for (const exercise of ['Zercher Squat', 'Old Machine Row']) {
      const { result, changed } = await run(upsertSession, {
        name: 'Legs',
        exercises: [slot('back squat'), slot(exercise)],
      });
      expect(result).toMatchObject({
        ok: false,
        code: 'not_found',
        detail: { issues: [{ path: ['exercises', 1, 'exercise'], code: 'not_found' }] },
      });
      expect(changed).toEqual({});
    }
  });

  it('is already_exists when the name is another session’s, in any case', async () => {
    expect((await run(upsertSession, { name: 'push a' })).result).toMatchObject({ ok: false, code: 'already_exists' });
    expect((await run(upsertSession, { session: 'Pull A', name: 'PUSH A' })).result).toMatchObject({
      ok: false,
      code: 'already_exists',
    });
  });

  it('is invalid_input for a name the file can’t hold, or reps the wrong way round', async () => {
    for (const name of ['', 'Push | Pull', 'Legs # 2', 'A → B', 'x'.repeat(51)]) {
      expect((await run(upsertSession, { name })).result).toMatchObject({ ok: false, code: 'invalid_input' });
    }
    const { result } = await run(upsertSession, { name: 'Legs', exercises: [slot('back squat', 3, 12, 8)] });
    expect(result).toMatchObject({
      ok: false,
      code: 'invalid_input',
      detail: { issues: [{ path: ['exercises', 0, 'reps'] }] },
    });
  });
});

describe('delete_session', () => {
  it('removes the session and its rotation entries, and says the rotation named it', async () => {
    const { result, changed } = await run(deleteSession, { session: 'push a' });
    expect(result).toMatchObject({ ok: true, value: { session: 'Push A', inRotation: true } });
    expect(changed).toEqual(await screen((s, a) => s.updateProgram(a, md => removeSession(md, 'Push A'))));
    expect(program({ ...seedFiles(), ...(changed as Record<string, string>) }).rotation).toEqual(['Pull A']);
  });

  it('is not_found for an unknown session', async () => {
    expect((await run(deleteSession, { session: 'Legs' })).result).toMatchObject({ ok: false, code: 'not_found' });
  });
});

describe('move_session', () => {
  it('moves a session as the screen’s Up button does', async () => {
    const { result, changed } = await run(moveSession, { session: 'Push A', delta: -1 });
    expect(result).toMatchObject({ ok: true, value: { moved: true } });
    expect(changed).toEqual(await screen((s, a) => s.updateProgram(a, md => moveSessionMd(md, 'Push A', -1))));
  });

  it('changes nothing at either end', async () => {
    const { result, changed } = await run(moveSession, { session: 'Pull A', delta: -1 });
    expect(result).toMatchObject({ ok: true, value: { moved: false } });
    expect(changed).toEqual({});
  });

  it('is invalid_input for any step but -1 or 1, and not_found for an unknown session', async () => {
    expect((await run(moveSession, { session: 'Pull A', delta: 2 })).result).toMatchObject({ code: 'invalid_input' });
    expect((await run(moveSession, { session: 'Legs', delta: 1 })).result).toMatchObject({ code: 'not_found' });
  });
});

describe('set_rotation', () => {
  it('writes the rotation as the split form does, keeping the text after the chain', async () => {
    const { result, changed } = await run(setRotation, { sessions: ['push a', 'Pull A', 'Push A'] });
    expect(result).toMatchObject({ ok: true, value: { rotation: ['Push A', 'Pull A', 'Push A'] } });
    const { title, description } = program();
    const rotation = ['Push A', 'Pull A', 'Push A'];
    expect(changed).toEqual(
      await screen((s, a) => s.updateProgram(a, md => setRotationMd(setSplitInfo(md, title, description), rotation))),
    );
    expect(changed[PROGRAM]).toContain('- rotation: Push A → Pull A → Push A, with Legs fitted in flexibly');
  });

  it('clears the rotation with an empty list', async () => {
    const { result, changed } = await run(setRotation, { sessions: [] });
    expect(result.ok).toBe(true);
    expect(parseProgram(changed[PROGRAM]!).rotation).toEqual([]);
  });

  it('is not_found for a session that isn’t in the split, naming which one', async () => {
    const { result, changed } = await run(setRotation, { sessions: ['Pull A', 'Legs'] });
    expect(result).toMatchObject({
      ok: false,
      code: 'not_found',
      detail: { candidates: ['Pull A', 'Push A'], issues: [{ path: ['sessions', 1], code: 'not_found' }] },
    });
    expect(changed).toEqual({});
  });
});

describe('rename_split', () => {
  it('renames as the split form does, keeping the description when left out', async () => {
    const { result, changed } = await run(renameSplit, { title: '  Sam’s split ' });
    expect(result).toMatchObject({ ok: true, value: { title: 'Sam’s split' } });
    const { description, rotation } = program();
    expect(changed).toEqual(
      await screen((s, a) =>
        s.updateProgram(a, md => setRotationMd(setSplitInfo(md, 'Sam’s split', description), rotation)),
      ),
    );
  });

  it('changes the description when given', async () => {
    const { changed } = await run(renameSplit, { title: 'Sam', description: 'Two days.' });
    expect(changed).toEqual(await screen((s, a) => s.updateProgram(a, md => setSplitInfo(md, 'Sam', 'Two days.'))));
  });

  it('is invalid_input for an empty name or one with | or a line break, not_found with no split', async () => {
    for (const title of [' ', 'A | B', 'A\nB']) {
      expect((await run(renameSplit, { title })).result).toMatchObject({ code: 'invalid_input' });
    }
    const seed = seedFiles();
    delete seed[PROGRAM];
    expect((await run(renameSplit, { title: 'Sam' }, { seed })).result).toMatchObject({ code: 'not_found' });
  });
});

describe('pause_split', () => {
  it('pauses or ends the active split as the screen does', async () => {
    for (const status of ['paused', 'ended'] as const) {
      const { result, changed } = await run(pauseSplit, { status });
      expect(result).toMatchObject({ ok: true, value: { status } });
      expect(changed).toEqual(await screen((s, a) => s.setSplitStatus(a, status)));
    }
  });

  it('writes nothing when it already has that status, and is not_found with no split', async () => {
    const seed: Record<string, string> = { ...seedFiles(), [PROGRAM]: OLD_SPLIT };
    expect((await run(pauseSplit, { status: 'paused' }, { seed })).changed).toEqual({});
    delete seed[PROGRAM];
    expect((await run(pauseSplit, { status: 'paused' }, { seed })).result).toMatchObject({ code: 'not_found' });
  });
});

describe('create_split', () => {
  const input = {
    name: 'Legs and arms',
    description: 'Two days.',
    rotation: ['legs', 'Arms'],
    sessions: [
      { name: 'Legs', exercises: [{ ...slot('back squat', 3, 5, 8), load: 100 }] },
      { name: 'Arms', description: 'Pump.', exercises: [{ ...slot('Cable Curl', 2), load: 0 }] },
    ],
  };
  const plan = (kg: number): Plan => ({
    name: 'Legs and arms',
    description: 'Two days.',
    rotation: ['Legs', 'Arms'],
    sessions: [
      { name: 'Legs', description: '', slots: [{ exercise: 'Barbell Squat', sets: 3, reps: [5, 8], kg }] },
      { name: 'Arms', description: 'Pump.', slots: [{ exercise: 'Cable Curl', sets: 2, reps: [8, 12], kg: 0 }] },
    ],
  });
  /** The split builder's Start: the split, its exercises into the list, and today's first session. */
  const builder = (p: Plan) =>
    screen(async (s, a) => {
      await s.startSplit(a, planToProgram(p));
      for (const k of p.sessions.flatMap(x => x.slots)) await s.saveExercise(k.exercise, CATALOG[k.exercise]!);
      await s.replaceDay(a, SAMPLE_CTX.today, planToLog(p, SAMPLE_CTX.today));
    });

  it('starts the split as the split builder does', async () => {
    const { result, changed } = await run(createSplit, input);
    expect(result).toMatchObject({ ok: true, value: { split: 'Legs and arms', today: true } });
    expect(changed).toEqual(await builder(plan(100)));
    const kept = Object.entries(changed).filter(([path]) => path.startsWith('athletes/sam/splits/'));
    expect(kept).toHaveLength(1);
    expect(parseProgram(kept[0]![1]!)).toMatchObject({ title: program().title, status: 'paused' });
    expect(changed[TODAY_LOG]).toContain('- Barbell Squat: 100 x 5-8, 100 x 5-8, 100 x 5-8');
  });

  it('stores imperial loads in kg, rounded as the screens round', async () => {
    const { changed } = await run(createSplit, input, { ctx: { ...SAMPLE_CTX, units: 'imperial' } });
    expect(changed).toEqual(await builder(plan(45.36)));
    expect(changed[TODAY_LOG]).toContain('- Barbell Squat: 45.36 x 5-8');
  });

  it('is not_found for a rotation name that isn’t one of its sessions, or an unknown exercise', async () => {
    const badRotation = await run(createSplit, { ...input, rotation: ['Legs', 'Back'] });
    expect(badRotation.result).toMatchObject({
      code: 'not_found',
      detail: { candidates: ['Legs', 'Arms'], issues: [{ path: ['rotation', 1] }] },
    });
    const sessions = [input.sessions[0]!, { name: 'Arms', exercises: [{ ...slot('Zercher Squat'), load: 60 }] }];
    const badExercise = await run(createSplit, { ...input, sessions });
    expect(badExercise.result).toMatchObject({
      code: 'not_found',
      detail: { issues: [{ path: ['sessions', 1, 'exercises', 0, 'exercise'] }] },
    });
    expect(badRotation.changed).toEqual({});
    expect(badExercise.changed).toEqual({});
  });

  it('is already_exists for two sessions with one name, invalid_input for what the builder refuses', async () => {
    const twice = { ...input, sessions: [input.sessions[0]!, { ...input.sessions[1]!, name: 'LEGS' }] };
    expect((await run(createSplit, twice)).result).toMatchObject({
      code: 'already_exists',
      detail: { issues: [{ path: ['sessions', 1, 'name'] }] },
    });
    for (const bad of [
      { ...input, rotation: [] },
      { ...input, sessions: [] },
      { ...input, sessions: [{ name: 'Legs', exercises: [] }] },
      { ...input, sessions: [{ name: 'Legs', exercises: [{ ...slot('back squat', 11), load: 100 }] }] },
    ]) {
      expect((await run(createSplit, bad)).result).toMatchObject({ code: 'invalid_input' });
    }
  });

  it('leaves today alone when a set is already logged today', async () => {
    const seed = {
      ...seedFiles(),
      [TODAY_LOG]: '---\ndate: 2026-12-12\nsession: Pull A\n---\n\n## Actual\n- Cable Curl: 20 x 10\n',
    };
    const { result, changed } = await run(createSplit, input, { seed });
    expect(result).toMatchObject({ ok: true, value: { today: false } });
    expect(changed[TODAY_LOG]).toBeUndefined();
  });
});

describe('saved splits', () => {
  it('activate_split swaps a saved split in by its title, as Use this split does', async () => {
    const { result, changed } = await run(activateSplit, { split: 'old upper lower' });
    expect(result).toMatchObject({ ok: true, value: { split: 'old.md' } });
    expect(changed).toEqual(await screen((s, a) => s.activateSplit(a, 'old.md')));
  });

  it('activate_split resumes the paused active split by its title, as Resume does', async () => {
    const seed = { ...seedFiles(), [PROGRAM]: OLD_SPLIT.replace('Old upper lower', 'Current') };
    const { result, changed } = await run(activateSplit, { split: 'current' }, { seed });
    expect(result).toMatchObject({ ok: true, value: { split: 'program.md' } });
    expect(changed).toEqual(await screen((s, a) => s.setSplitStatus(a, 'active'), seed));
    expect((await run(activateSplit, { split: program().title })).changed).toEqual({});
  });

  it('duplicate_split copies a saved split as Duplicate does', async () => {
    const { result, changed } = await run(duplicateSplit, { split: 'old' });
    expect(result).toMatchObject({ ok: true, value: { split: 'old.md' } });
    expect(changed).toEqual(await screen((s, a) => s.duplicateSplit(a, 'old.md')));
  });

  it('delete_split removes a saved split as Delete does', async () => {
    const { result, changed } = await run(deleteSplit, { split: 'Old upper lower' });
    expect(result).toMatchObject({ ok: true, value: { split: 'old.md' } });
    expect(changed).toEqual(await screen((s, a) => s.deleteSplit(a, 'old.md')));
    expect(changed).toEqual({ [SAVED]: null });
  });

  it('never duplicates or deletes the active split: not_found, the saved ones as candidates', async () => {
    for (const command of [deleteSplit, duplicateSplit]) {
      const { result, changed } = await run(command, { split: program().title });
      expect(result).toMatchObject({ ok: false, code: 'not_found', detail: { candidates: ['old.md'] } });
      expect(changed).toEqual({});
    }
  });

  it('is invalid_input for a blank, missing or extra name, or a status it doesn’t know', async () => {
    for (const command of [activateSplit, duplicateSplit, deleteSplit]) {
      for (const input of [{ split: '' }, { split: '   ' }, {}, { split: 'old', file: 'old.md' }]) {
        const { result, changed } = await run(command, input);
        expect(result).toMatchObject({ ok: false, code: 'invalid_input' });
        expect(changed).toEqual({});
      }
    }
    for (const input of [{ status: 'stopped' }, { status: 'active' }, {}]) {
      expect((await run(pauseSplit, input)).result).toMatchObject({ ok: false, code: 'invalid_input' });
    }
  });

  it('never matches a saved split with no title by a blank name, nor lists it as close to every miss', async () => {
    const seed: Record<string, string> = {
      ...seedFiles(),
      'athletes/sam/splits/a.md': '## Sessions\n',
      'athletes/sam/splits/b.md': OLD_SPLIT,
    };
    delete seed[SAVED];
    const { result, changed } = await run(deleteSplit, { split: 'nope' }, { seed });
    expect(result).toMatchObject({ ok: false, code: 'not_found', detail: { candidates: ['a.md', 'b.md'] } });
    expect(changed).toEqual({});
    expect((await run(deleteSplit, { split: 'a' }, { seed })).changed).toEqual({ 'athletes/sam/splits/a.md': null });
  });

  it('is ambiguous when a saved split has the active split’s title', async () => {
    const seed = { ...seedFiles(), [SAVED]: OLD_SPLIT.replace('Old upper lower', program().title) };
    expect((await run(activateSplit, { split: program().title.toUpperCase() }, { seed })).result).toMatchObject({
      code: 'ambiguous',
      detail: { candidates: ['program.md', 'old.md'] },
    });
  });
});
