import { describe, expect, it } from 'vitest';
import { emptyForm, formFrom, validateExercise, type ExerciseForm } from '../exercise-edit.ts';
import { createFsStore } from '../store/fs-store.ts';
import { memoryFs } from '../store/memory-fs.ts';
import type { ExerciseDisplay, ExerciseNames } from '../types.ts';
import { createCommandRunner, type Command, type CommandContext, type CommandInput } from './define.ts';
import { archiveExercise, daysUsing, deleteExercise, resolveExercise, saveExercise } from './exercises.ts';
import { diffFiles, SAMPLE_CTX, sampleFiles } from './test-helpers.ts';

const SIDECAR = 'exercises.app.json';
const COACH = 'exercises.md';

/** The app's bundled list, as exercises.json would give it. */
const CATALOG: ExerciseNames = {
  'Underhand Lat Pulldown': {
    name: 'Underhand Lat Pulldown',
    kit: 'cable',
    side: '',
    aliases: ['lat pulldown'],
    equipment: 'cable',
    primaryMuscles: ['lats'],
  },
  'Cable Curl': { name: 'Cable Curl', kit: 'cable', side: '', aliases: ['curl'] },
  'Hammer Curl': { name: 'Hammer Curl', kit: 'dumbbell', side: '', aliases: ['curl'] },
  'Old Machine Row': { name: 'Old Machine Row', kit: 'machine', side: '', archived: true },
};

/** App-made exercises: one nobody has done, and one with the same log name as a logged exercise. */
const MADE: ExerciseNames = {
  'Band Pull Apart': {
    name: 'Band Pull Apart',
    kit: '',
    side: '',
    equipment: 'bands',
    primaryMuscles: ['shoulders'],
    level: 'beginner',
    mechanic: 'isolation',
    category: 'strength',
    aliases: ['pull apart'],
    custom: true,
  },
  'Cable Curl': { ...CATALOG['Cable Curl']!, custom: true },
};

/** sample-data/ plus the app's sidecar with the app-made exercises. */
const seedFiles = (): Record<string, string> => ({
  ...sampleFiles(),
  [SIDECAR]: JSON.stringify(MADE, null, 2) + '\n',
});

async function run<S extends CommandInput, T>(
  command: Command<S, T>,
  input: unknown,
  { ctx = SAMPLE_CTX, seed = seedFiles() }: { ctx?: CommandContext; seed?: Record<string, string> } = {},
) {
  const fs = memoryFs(seed);
  const result = await createCommandRunner(fs, CATALOG).run(command, ctx, input);
  return { result, changed: diffFiles(seed, fs.files) };
}

/** What the Exercises screen writes for the same change: its own store calls on a fresh copy of the same files. */
async function screen(act: (store: ReturnType<typeof createFsStore>, names: ExerciseNames) => Promise<unknown>) {
  const seed = seedFiles();
  const fs = memoryFs(seed);
  const store = createFsStore(fs, CATALOG);
  await act(store, await store.readExerciseNames());
  return diffFiles(seed, fs.files);
}

const takenBesides = (names: ExerciseNames, id: string | null) =>
  new Set(Object.entries(names).flatMap(([k, v]) => (k === id ? [] : [k.toLowerCase(), v.name.toLowerCase()])));

/** The add form's Save (src/features/library/exerciseForm.ts): the form as typed, validated, saved under its name. */
const screenAdd = (form: Partial<ExerciseForm>) =>
  screen(async (store, names) => {
    const { value } = validateExercise({ ...emptyForm(), ...form }, takenBesides(names, null));
    await store.saveExercise(value!.name, { ...value!, custom: true });
  });

/** The edit form's Save (src/features/library/exerciseForm.ts), with `form` typed over the exercise's current form. */
const screenEdit = (id: string, form: Partial<ExerciseForm>) =>
  screen(async (store, names) => {
    const existing = names[id]!;
    const { value } = validateExercise({ ...formFrom(existing), ...form }, takenBesides(names, id));
    const old = existing.name;
    const given = value!.aliases ?? [];
    const aliases = value!.name !== old && !given.includes(old) ? [...given, old] : given;
    const next: ExerciseDisplay = { ...existing, ...value!, aliases };
    delete next.description;
    delete next.cues;
    delete next.links;
    await store.saveExercise(id, {
      ...next,
      ...(value!.description ? { description: value!.description } : {}),
      ...(value!.cues ? { cues: value!.cues } : {}),
      ...(value!.links ? { links: value!.links } : {}),
    });
  });

const sidecar = (changed: Record<string, string | null>) => JSON.parse(changed[SIDECAR]!) as ExerciseNames;

describe('resolveExercise', () => {
  const store = { readExerciseNames: async () => ({ ...CATALOG, ...MADE }) };

  it('finds an exercise by log name, display name or alias, in any case, archived ones too', async () => {
    expect(await resolveExercise(store, ' underhand lat pulldown ')).toEqual({
      ok: true,
      value: 'Underhand Lat Pulldown',
    });
    expect(await resolveExercise(store, 'LAT PULLDOWN')).toEqual({ ok: true, value: 'Underhand Lat Pulldown' });
    expect(await resolveExercise(store, 'pull apart')).toEqual({ ok: true, value: 'Band Pull Apart' });
    expect(await resolveExercise(store, 'old machine row')).toEqual({ ok: true, value: 'Old Machine Row' });
  });

  it('is ambiguous when an alias names two exercises', async () => {
    expect(await resolveExercise(store, 'Curl')).toEqual({
      ok: false,
      code: 'ambiguous',
      detail: { candidates: ['Cable Curl', 'Hammer Curl'] },
    });
  });

  it('never picks a near miss: not_found with the names that contain it', async () => {
    expect(await resolveExercise(store, 'pulldown')).toEqual({
      ok: false,
      code: 'not_found',
      detail: { candidates: ['Underhand Lat Pulldown'] },
    });
    expect(await resolveExercise(store, '   ')).toMatchObject({ ok: false, code: 'not_found' });
  });
});

describe('daysUsing', () => {
  it('counts the days that plan or log an exercise', async () => {
    const fs = memoryFs(seedFiles());
    const logs = await createFsStore(fs, CATALOG).readLogs('sam');
    expect(daysUsing(logs, 'Cable Curl')).toBe(Object.keys(logs).length);
    expect(daysUsing(logs, 'Band Pull Apart')).toBe(0);
  });
});

describe('save_exercise: add', () => {
  const input = {
    name: ' Face Pull ',
    kit: 'Rope',
    equipment: 'cable',
    muscle: 'shoulders',
    mechanic: 'isolation',
    aliases: ['rope pull', 'rear delt pull'],
    cues: ['Elbows high', 'Pull to the eyes'],
    links: [{ url: 'https://example.com/face-pull' }, { title: 'Demo', url: 'https://example.com/demo' }],
  };

  it('writes byte for byte what the add form writes', async () => {
    const { result, changed } = await run(saveExercise, input);
    expect(result).toMatchObject({ ok: true, value: { exercise: 'Face Pull', name: 'Face Pull', added: true } });
    expect(changed).toEqual(
      await screenAdd({
        name: 'Face Pull',
        kit: 'Rope',
        equipment: 'cable',
        muscle: 'shoulders',
        mechanic: 'isolation',
        aliases: 'rope pull, rear delt pull',
        cues: 'Elbows high\nPull to the eyes',
        links: 'https://example.com/face-pull\nDemo | https://example.com/demo',
      }),
    );
    expect(Object.keys(changed).sort()).toEqual([SIDECAR, COACH]);
    expect(sidecar(changed)['Face Pull']).toMatchObject({ custom: true, aliases: ['rope pull', 'rear delt pull'] });
    expect(changed[COACH]).toContain('| Face Pull | rope pull; rear delt pull | cable | shoulders | no |');
  });

  it('writes the same in imperial: an exercise has no loads to convert', async () => {
    const metric = await run(saveExercise, input);
    const imperial = await run(saveExercise, input, { ctx: { ...SAMPLE_CTX, units: 'imperial' } });
    expect(imperial.changed).toEqual(metric.changed);
  });

  it('needs a name, equipment, muscle and mechanic for a new exercise', async () => {
    for (const missing of ['name', 'equipment', 'muscle', 'mechanic']) {
      const { result, changed } = await run(saveExercise, { ...input, [missing]: undefined });
      expect(result).toMatchObject({ ok: false, code: 'invalid_input', detail: { issues: [{ path: [missing] }] } });
      expect(changed).toEqual({});
    }
  });

  it('refuses another exercise’s alias, extra spaces, and a name exercises.md gives to another', async () => {
    const seed = {
      ...seedFiles(),
      [COACH]: sampleFiles()[COACH]!.replace(/\n*$/, '') + '\n| Hammer Curl | my curl | | | no |\n',
    };
    for (const [name, owner] of [
      ['Pull Apart', 'Band Pull Apart'],
      ['band   pull  apart', 'Band Pull Apart'],
      ['My  Curl', 'Hammer Curl'],
    ]) {
      const refused = await run(saveExercise, { ...input, name }, { seed });
      expect(refused.result).toMatchObject({ ok: false, code: 'already_exists', detail: { candidates: [owner] } });
      expect(refused.changed).toEqual({});
    }
    const aliased = await run(saveExercise, { ...input, name: 'Face Pull', aliases: ['Pull  Apart'] }, { seed });
    expect(aliased.result).toMatchObject({ code: 'already_exists', detail: { candidates: ['Band Pull Apart'] } });
    expect(aliased.changed).toEqual({});
    const { changed } = await run(saveExercise, { ...input, name: 'Face   Pull' }, { seed });
    expect(sidecar(changed)['Face Pull']?.name).toBe('Face Pull');
  });

  it('refuses a name another exercise has (log name or display name, any case)', async () => {
    for (const name of ['cable curl', ' Band Pull Apart ', 'old machine row']) {
      const { result: refused, changed } = await run(saveExercise, { ...input, name });
      expect(refused).toMatchObject({ ok: false, code: 'already_exists' });
      expect(changed).toEqual({});
    }
    const { result } = await run(saveExercise, { ...input, name: 'CABLE CURL' });
    expect(result).toMatchObject({ detail: { candidates: ['Cable Curl'] } });
  });

  it.each([
    ['a blank name', { name: '   ' }, 'name'],
    ['a name with |', { name: 'Face | Pull' }, 'name'],
    ['a name with :', { name: 'Face: Pull' }, 'name'],
    ['a name over 60 characters', { name: 'x'.repeat(61) }, 'name'],
    ['an unknown muscle', { muscle: 'back' }, 'muscle'],
    ['an alias with a comma', { aliases: ['rope, pull'] }, 'aliases'],
    ['a blank alias', { aliases: [' '] }, 'aliases'],
    ['a cue over two lines', { cues: ['one\ntwo'] }, 'cues'],
    ['a link that is not a web address', { links: [{ url: 'example.com' }] }, 'links'],
    ['a link title with |', { links: [{ title: 'a | b', url: 'https://example.com' }] }, 'links'],
    ['an equipment line over 60 characters', { kit: 'x'.repeat(61) }, 'kit'],
    ['a key it does not know', { colour: 'red' }, null],
  ])('refuses %s as invalid_input and writes nothing', async (_what, change, path) => {
    const { result, changed } = await run(saveExercise, { ...input, ...change });
    expect(result).toMatchObject({ ok: false, code: 'invalid_input' });
    if (path && !result.ok) expect(result.detail?.issues?.[0]?.path[0]).toBe(path);
    expect(changed).toEqual({});
  });
});

describe('save_exercise: change', () => {
  it('renames as the edit form does: the log name stays, the old name becomes an alias', async () => {
    const { result, changed } = await run(saveExercise, { exercise: 'pull apart', name: 'Band Pull-Apart' });
    expect(result).toMatchObject({
      ok: true,
      value: { exercise: 'Band Pull Apart', name: 'Band Pull-Apart', added: false },
    });
    expect(changed).toEqual(await screenEdit('Band Pull Apart', { name: 'Band Pull-Apart' }));
    expect(sidecar(changed)['Band Pull Apart']?.aliases).toEqual(['pull apart', 'Band Pull Apart']);
  });

  it('changes only what is given, like the edit form, also for a bundled exercise', async () => {
    const input = { exercise: 'lat pulldown', cues: ['Chest up'], side: 'L/R', description: 'Pull low.' };
    const { result, changed } = await run(saveExercise, input);
    expect(result).toMatchObject({ ok: true, value: { exercise: 'Underhand Lat Pulldown', added: false } });
    expect(changed).toEqual(
      await screenEdit('Underhand Lat Pulldown', { cues: 'Chest up', side: 'L/R', description: 'Pull low.' }),
    );
    expect(sidecar(changed)['Underhand Lat Pulldown']).toMatchObject({ name: 'Underhand Lat Pulldown', side: 'L/R' });
  });

  it('clears the cues, links or aliases given as an empty list', async () => {
    const { changed } = await run(saveExercise, { exercise: 'Band Pull Apart', aliases: [] });
    expect(changed).toEqual(await screenEdit('Band Pull Apart', { aliases: '' }));
    expect(sidecar(changed)['Band Pull Apart']?.aliases).toEqual([]);
  });

  it('may keep its own name in another case, but not take another exercise’s', async () => {
    expect((await run(saveExercise, { exercise: 'Band Pull Apart', name: 'band pull apart' })).result).toMatchObject({
      ok: true,
    });
    const { result, changed } = await run(saveExercise, { exercise: 'Band Pull Apart', name: 'Hammer curl' });
    expect(result).toMatchObject({ ok: false, code: 'already_exists', detail: { candidates: ['Hammer Curl'] } });
    expect(changed).toEqual({});
  });

  it('is not_found or ambiguous for a name that is not one exercise, and writes nothing', async () => {
    const missing = await run(saveExercise, { exercise: 'Face Pull', kit: 'Rope' });
    expect(missing.result).toMatchObject({ ok: false, code: 'not_found' });
    expect(missing.changed).toEqual({});
    const both = await run(saveExercise, { exercise: 'curl', kit: 'Rope' });
    expect(both.result).toMatchObject({ ok: false, code: 'ambiguous' });
    expect(both.changed).toEqual({});
  });

  it('refuses invalid input when changing', async () => {
    const { result, changed } = await run(saveExercise, { exercise: '  ', kit: 'Rope' });
    expect(result).toMatchObject({ ok: false, code: 'invalid_input' });
    expect(changed).toEqual({});
  });
});

describe('archive_exercise', () => {
  it('archives as the Archive button does', async () => {
    const { result, changed } = await run(archiveExercise, { exercise: 'hammer curl' });
    expect(result).toEqual({
      ok: true,
      value: { exercise: 'Hammer Curl', archived: true, changed: true },
      wrote: expect.any(Array),
    });
    expect(changed).toEqual(
      await screen((store, names) => store.saveExercise('Hammer Curl', { ...names['Hammer Curl']!, archived: true })),
    );
  });

  it('restores as the Restore button does', async () => {
    const { result, changed } = await run(archiveExercise, { exercise: 'Old Machine Row', archived: false });
    expect(result).toMatchObject({ ok: true, value: { archived: false, changed: true } });
    expect(changed).toEqual(
      await screen((store, names) =>
        store.saveExercise('Old Machine Row', { ...names['Old Machine Row']!, archived: false }),
      ),
    );
  });

  it('writes nothing when it is already so', async () => {
    const { result, changed } = await run(archiveExercise, { exercise: 'Old Machine Row' });
    expect(result).toMatchObject({ ok: true, value: { archived: true, changed: false } });
    expect(changed).toEqual({});
  });

  it('is not_found, ambiguous or invalid_input without writing', async () => {
    for (const [input, code] of [
      [{ exercise: 'Face Pull' }, 'not_found'],
      [{ exercise: 'curl' }, 'ambiguous'],
      [{ exercise: '' }, 'invalid_input'],
      [{ exercise: 'Hammer Curl', archived: 'yes' }, 'invalid_input'],
    ] as const) {
      const { result, changed } = await run(archiveExercise, input);
      expect(result).toMatchObject({ ok: false, code });
      expect(changed).toEqual({});
    }
  });
});

describe('delete_exercise', () => {
  it('deletes an unused app-made exercise as the Delete button does', async () => {
    const { result, changed } = await run(deleteExercise, { exercise: 'pull apart' });
    expect(result).toMatchObject({ ok: true, value: { exercise: 'Band Pull Apart' } });
    expect(changed).toEqual(await screen(store => store.removeExercise('Band Pull Apart')));
    expect(sidecar(changed)['Band Pull Apart']).toBeUndefined();
  });

  it('refuses a bundled exercise (built_in) or one a day uses (in_use), as the screen does', async () => {
    const builtIn = await run(deleteExercise, { exercise: 'Hammer Curl' });
    expect(builtIn.result).toMatchObject({
      ok: false,
      code: 'invalid_input',
      detail: { issues: [{ path: ['exercise'], code: 'built_in' }] },
    });
    const used = await run(deleteExercise, { exercise: 'Cable Curl' });
    expect(used.result).toMatchObject({
      ok: false,
      code: 'invalid_input',
      detail: { issues: [{ path: ['exercise'], code: 'in_use' }] },
    });
    expect([builtIn.changed, used.changed]).toEqual([{}, {}]);
  });

  it('refuses one a session of the split lists, though no day does (#911)', async () => {
    const seed = {
      ...seedFiles(),
      [`athletes/${SAMPLE_CTX.athlete}/program.md`]:
        '# Program: S\n\n## Sessions\n\n### A\n\n| Exercise | Sets x Reps |\n|---|---|\n| Band Pull Apart | 3 x 8 |\n',
    };
    const { result, changed } = await run(deleteExercise, { exercise: 'Band Pull Apart' }, { seed });
    expect(result).toMatchObject({ ok: false, detail: { issues: [{ path: ['exercise'], code: 'in_use' }] } });
    expect(changed).toEqual({});
  });

  it('refuses one only a saved split lists (#911)', async () => {
    const seed = {
      ...seedFiles(),
      [`athletes/${SAMPLE_CTX.athlete}/splits/other.md`]:
        '# Program: O\n\n## Sessions\n\n### A\n\n| Exercise | Sets x Reps |\n|---|---|\n| Band Pull Apart | 3 x 8 |\n',
    };
    const { result } = await run(deleteExercise, { exercise: 'Band Pull Apart' }, { seed });
    expect(result).toMatchObject({ ok: false, detail: { issues: [{ path: ['exercise'], code: 'in_use' }] } });
  });

  it('is not_found or invalid_input without writing', async () => {
    for (const [input, code] of [
      [{ exercise: 'Face Pull' }, 'not_found'],
      [{ exercise: ' ' }, 'invalid_input'],
      [{}, 'invalid_input'],
    ] as const) {
      const { result, changed } = await run(deleteExercise, input);
      expect(result).toMatchObject({ ok: false, code });
      expect(changed).toEqual({});
    }
  });
});
