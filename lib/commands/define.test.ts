import { describe, expect, expectTypeOf, it, vi } from 'vitest';
import { z } from 'zod';
import { StaleLogError } from '../store/fs-store.ts';
import { memoryFs } from '../store/memory-fs.ts';
import { NAMES } from '../../test/store-helpers.ts';
import { toKg } from '../units.ts';
import {
  CommandError,
  createCommandRunner,
  defineCommand,
  fail,
  ok,
  parseInput,
  toToolSchema,
  type CommandResult,
} from './define.ts';
import { changedByStore, runCommand, sampleFiles, sampleRunner, SAMPLE_CTX } from './test-helpers.ts';

/** A sample command in the shape the per-area issues (#121-#124) will use. */
const logSet = defineCommand({
  name: 'log_set',
  input: z.strictObject({
    exercise: z.string().min(1),
    load: z.number(),
    reps: z.number().int(),
    date: z.iso.date().optional(),
  }),
  run: async (store, ctx, input) => {
    const date = input.date ?? ctx.today;
    await store.appendSet(ctx.athlete, date, input.exercise, String(toKg(input.load, ctx.units)), String(input.reps));
    return ok({ date });
  },
});

/** Writes two files: exercises.app.json and the coach's exercises.md. */
const saveExercise = defineCommand({
  name: 'save_exercise',
  input: z.strictObject({ id: z.string().min(1), name: z.string().min(1), kit: z.string().default('') }),
  run: async (store, _ctx, input) => {
    await store.saveExercise(input.id, { name: input.name, kit: input.kit, side: '' });
    return ok(input.id);
  },
});

describe('defineCommand', () => {
  it('types the input from the schema and the result from run', () => {
    expectTypeOf<Parameters<typeof logSet.run>[2]>().toEqualTypeOf<{
      exercise: string;
      load: number;
      reps: number;
      date?: string | undefined;
    }>();
    const { runner } = sampleRunner();
    expectTypeOf(runner.run(logSet, SAMPLE_CTX, {})).resolves.toEqualTypeOf<CommandResult<{ date: string }>>();
  });

  it('refuses a name a tool cannot have', () => {
    expect(() => defineCommand({ name: 'log set', input: z.strictObject({}), run: async () => ok(1) })).toThrow();
  });
});

describe('running a command', () => {
  it('returns invalid_input with the issue paths and never calls the store', async () => {
    const run = vi.fn(async () => ok(null));
    const spy = defineCommand({ name: 'spy', input: logSet.input, run });
    const { result, changed } = await runCommand(spy, { exercise: '', load: '80', reps: 8.5, extra: 1 });
    expect(run).not.toHaveBeenCalled();
    expect(changed).toEqual({});
    expect(result).toEqual({
      ok: false,
      code: 'invalid_input',
      detail: {
        issues: [
          { path: ['exercise'], code: 'too_small' },
          { path: ['load'], code: 'invalid_type' },
          { path: ['reps'], code: 'invalid_type' },
          { path: [], code: 'unrecognized_keys', keys: ['extra'] },
        ],
      },
      wrote: [],
    });
  });

  it('puts no range limits on loads or reps', () => {
    expect(parseInput(logSet, { exercise: 'Bench Press', load: 1000, reps: 500 }).ok).toBe(true);
    expect(parseInput(logSet, { exercise: 'Bench Press', load: -20, reps: 0 }).ok).toBe(true);
  });

  it('fills wrote from the store wrapper: two files, each before and after', async () => {
    const seed = sampleFiles();
    const { result, changed } = await runCommand(saveExercise, { id: 'Zercher Squat', name: 'Zercher Squat' });
    if (!result.ok) throw new Error(result.code);
    expect(result.wrote.map(w => w.path).sort()).toEqual(['exercises.app.json', 'exercises.md']);
    for (const w of result.wrote) {
      expect(w.before).toBe(seed[w.path] ?? null);
      expect(w.after).toBe(changed[w.path]);
    }
  });

  it('records a created file as before null and a removed one as after null', async () => {
    const { runner } = sampleRunner();
    const created = await runner.run(logSet, SAMPLE_CTX, { exercise: 'Bench Press', load: 80, reps: 8 });
    if (!created.ok) throw new Error(created.code);
    expect(created.wrote).toEqual([
      { path: 'athletes/sam/log/2026-12-12.md', before: null, after: expect.stringContaining('Bench Press') },
    ]);
    const removeSet = defineCommand({
      name: 'delete_set',
      input: z.strictObject({}),
      run: async (store, ctx) => ok(await store.updateSet(ctx.athlete, ctx.today, 'Bench Press', 0, null)),
    });
    const removed = await runner.run(removeSet, SAMPLE_CTX, {});
    if (!removed.ok) throw new Error(removed.code);
    expect(removed.wrote).toEqual([
      { path: 'athletes/sam/log/2026-12-12.md', before: created.wrote[0]?.after, after: null },
    ]);
  });

  it('reports nothing for a command that writes nothing, and no wrote on a failure', async () => {
    const noop = defineCommand({ name: 'noop', input: z.strictObject({}), run: async () => ok(true) });
    const refuse = defineCommand({ name: 'refuse', input: z.strictObject({}), run: async () => fail('not_found') });
    expect(await runCommand(noop, {})).toMatchObject({ result: { ok: true, wrote: [] } });
    expect((await runCommand(refuse, {})).result).toEqual({ ok: false, code: 'not_found', wrote: [] });
  });

  it('turns a stale log into the stale code, and rethrows anything else with the journal closed', async () => {
    const stale = defineCommand({
      name: 'stale',
      input: z.strictObject({}),
      run: async () => {
        throw new StaleLogError('athletes/sam/log/2026-12-11.md', 'Cable Curl');
      },
    });
    expect((await runCommand(stale, {})).result).toEqual({
      ok: false,
      code: 'stale',
      detail: { path: 'athletes/sam/log/2026-12-11.md' },
      wrote: [],
    });
    const { runner } = sampleRunner();
    const broken = defineCommand({
      name: 'broken',
      input: z.strictObject({}),
      run: async store => {
        await store.appendSet('sam', '2026-12-12', 'Bench Press', '80', '8');
        throw new Error('boom');
      },
    });
    const thrown: unknown = await runner.run(broken, SAMPLE_CTX, {}).catch((e: unknown) => e);
    expect(thrown).toBeInstanceOf(CommandError);
    expect(thrown).toMatchObject({ command: 'broken', cause: new Error('boom') });
    expect((thrown as CommandError).wrote.map(w => w.path)).toEqual(['athletes/sam/log/2026-12-12.md']);
    const next = await runner.run(saveExercise, SAMPLE_CTX, { id: 'Dip', name: 'Dip' });
    expect(next.ok && next.wrote.map(w => w.path)).not.toContain('athletes/sam/log/2026-12-12.md');
  });

  it('reports what a command wrote before it failed, so undo can revert it', async () => {
    const writeThenFail = defineCommand({
      name: 'write_then_fail',
      input: z.strictObject({ stale: z.boolean() }),
      run: async (store, ctx, input) => {
        await store.appendSet(ctx.athlete, ctx.today, 'Bench Press', '80', '8');
        if (input.stale) throw new StaleLogError('athletes/sam/log/2026-12-11.md', 'Cable Curl');
        return fail('not_found');
      },
    });
    for (const stale of [false, true]) {
      const { result, changed } = await runCommand(writeThenFail, { stale });
      expect(result).toMatchObject({ ok: false, code: stale ? 'stale' : 'not_found' });
      expect(result.wrote).toEqual([
        { path: 'athletes/sam/log/2026-12-12.md', before: null, after: changed['athletes/sam/log/2026-12-12.md'] },
      ]);
    }
  });

  it('does not report a write that failed as a removed file', async () => {
    const fs = memoryFs(sampleFiles());
    const failing = {
      ...fs,
      writeText: async (path: string, text: string) => {
        if (path.endsWith('2026-12-13.md')) throw new Error('disk full');
        return fs.writeText(path, text);
      },
    };
    const runner = createCommandRunner(failing, NAMES);
    const tryTwo = defineCommand({
      name: 'try_two',
      input: z.strictObject({}),
      run: async (store, ctx) => {
        await store.appendSet(ctx.athlete, '2026-12-12', 'Bench Press', '80', '8');
        await store.appendSet(ctx.athlete, '2026-12-13', 'Bench Press', '80', '8').catch(() => '');
        return ok(null);
      },
    });
    const result = await runner.run(tryTwo, SAMPLE_CTX, {});
    expect(result.wrote.map(w => [w.path, w.after === null])).toEqual([['athletes/sam/log/2026-12-12.md', false]]);
  });

  it('gives screens a read-only store, so every write goes through run', () => {
    const { runner } = sampleRunner();
    expectTypeOf(runner.store).not.toHaveProperty('appendSet');
    expectTypeOf(runner.store).toHaveProperty('readLogs');
  });

  it('runs commands one at a time so their journals never mix', async () => {
    const { runner } = sampleRunner();
    const [a, b] = await Promise.all([
      runner.run(logSet, SAMPLE_CTX, { exercise: 'Bench Press', load: 80, reps: 8 }),
      runner.run(logSet, SAMPLE_CTX, { exercise: 'Row', load: 60, reps: 10, date: '2026-12-13' }),
    ]);
    expect(a.ok && a.wrote.map(w => w.path)).toEqual(['athletes/sam/log/2026-12-12.md']);
    expect(b.ok && b.wrote.map(w => w.path)).toEqual(['athletes/sam/log/2026-12-13.md']);
  });
});

describe('parity with the store', () => {
  it('changes exactly the files the screen’s direct store call does', async () => {
    const viaCommand = await runCommand(logSet, { exercise: 'Cable Curl', load: 20, reps: 10, date: '2026-12-11' });
    const viaStore = await changedByStore(store => store.appendSet('sam', '2026-12-11', 'Cable Curl', '20', '10'));
    expect(viaCommand.changed).toEqual(viaStore);
    expect(Object.keys(viaStore)).toEqual(['athletes/sam/log/2026-12-11.md']);
  });

  it('takes the person’s units and writes kg', async () => {
    const imperial = { ...SAMPLE_CTX, units: 'imperial' as const };
    const viaCommand = await runCommand(logSet, { exercise: 'Bench Press', load: 100, reps: 5 }, imperial);
    const viaStore = await changedByStore(store => store.appendSet('sam', '2026-12-12', 'Bench Press', '45.36', '5'));
    expect(viaCommand.changed).toEqual(viaStore);
  });
});

describe('toToolSchema', () => {
  it('gives a closed JSON schema with every field required or explicitly optional', () => {
    expect(toToolSchema(logSet)).toEqual({
      name: 'log_set',
      input_schema: {
        type: 'object',
        properties: {
          exercise: { type: 'string', minLength: 1 },
          load: { type: 'number' },
          reps: { type: 'integer', minimum: expect.any(Number), maximum: expect.any(Number) },
          date: expect.objectContaining({ type: 'string', format: 'date' }),
        },
        required: ['exercise', 'load', 'reps'],
        additionalProperties: false,
      },
    });
  });

  it('treats a field with a default as optional, as the model may leave it out', () => {
    const { input_schema } = toToolSchema(saveExercise);
    expect(input_schema.required).toEqual(['id', 'name']);
    expect(input_schema.properties).toHaveProperty('kit.default', '');
  });

  it('refuses a nested object that allows extra keys', () => {
    const loose = defineCommand({
      name: 'loose',
      input: z.strictObject({ set: z.object({ load: z.number() }) }),
      run: async () => ok(null),
    });
    expect(() => toToolSchema(loose)).toThrow('/properties/set');
  });

  it('refuses a record, whose keys are open', () => {
    const record = defineCommand({
      name: 'record',
      input: z.strictObject({ measurements: z.record(z.string(), z.number()) }),
      run: async () => ok(null),
    });
    expect(() => toToolSchema(record)).toThrow('/properties/measurements');
  });
});
