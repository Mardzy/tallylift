// Sample write tools for the #120 tests, in the shape #121-#124 will use: a set (apply), a bodyweight (apply),
// deleting a split (confirm), and commands that fail or throw after writing.
import { z } from 'zod';
import { defineCommand, fail, ok } from '../../commands/index.ts';
import { sampleRunner, sampleFiles } from '../../commands/test-helpers.ts';
import { toKg } from '../../units.ts';
import { createAgentWrites, writeTool } from './write.ts';

export const logSet = writeTool(
  defineCommand({
    name: 'log_set',
    input: z.strictObject({
      exercise: z.string().min(1),
      load: z.number(),
      reps: z.number().int(),
      date: z.iso.date(),
    }),
    run: async (store, ctx, input) => {
      await store.appendSet(
        ctx.athlete,
        input.date,
        input.exercise,
        String(toKg(input.load, ctx.units)),
        String(input.reps),
      );
      return ok({ date: input.date });
    },
  }),
  { tier: 'apply', description: 'Log one set.' },
);

export const setBodyweight = writeTool(
  defineCommand({
    name: 'set_bodyweight',
    input: z.strictObject({ value: z.number() }),
    run: async (store, ctx, input) => {
      await store.updateProfile(ctx.athlete, md => `${md ?? ''}\nbodyweight: ${toKg(input.value, ctx.units)}\n`);
      return ok(null);
    },
  }),
  { tier: 'apply', description: 'Set bodyweight.' },
);

export const deleteSplit = writeTool(
  defineCommand({
    name: 'delete_split',
    input: z.strictObject({ file: z.string().min(1) }),
    run: async (store, ctx, input) => {
      if (!(await store.listSplits(ctx.athlete)).some(s => s.file === input.file)) return fail('not_found');
      await store.deleteSplit(ctx.athlete, input.file);
      return ok(null);
    },
  }),
  { tier: 'confirm', description: 'Delete a saved split.' },
);

/** Writes the profile, then fails with a code: the write must not stay. */
export const failsAfterWrite = writeTool(
  defineCommand({
    name: 'fails_after_write',
    input: z.strictObject({}),
    run: async (store, ctx) => {
      await store.updateProfile(ctx.athlete, md => `${md ?? ''}\nhalf done\n`);
      return fail('refused_format');
    },
  }),
  { tier: 'apply', description: 'Test only.' },
);

/** Writes the profile, then throws: the chat gets `crashed` and the write must not stay. */
export const crashesAfterWrite = writeTool(
  defineCommand({
    name: 'crashes_after_write',
    input: z.strictObject({}),
    run: async (store, ctx) => {
      await store.updateProfile(ctx.athlete, md => `${md ?? ''}\nhalf done\n`);
      throw new Error('disk on fire');
    },
  }),
  { tier: 'apply', description: 'Test only.' },
);

/** Writes the profile, lets `between` change files elsewhere (a screen, sync), then fails. */
export const failsAfterOutsideEdit = (between: () => void) =>
  writeTool(
    defineCommand({
      name: 'fails_after_outside_edit',
      input: z.strictObject({}),
      run: async (store, ctx) => {
        await store.updateProfile(ctx.athlete, md => `${md ?? ''}\nhalf done\n`);
        between();
        return fail('refused_format');
      },
    }),
    { tier: 'apply', description: 'Test only.' },
  );

export const TEST_TOOLS = [logSet, setBodyweight, deleteSplit, failsAfterWrite, crashesAfterWrite];

/** Agent writes over an in-memory copy of `seed` (sample-data/ by default); `fs.files` is what is "on disk". */
export function sampleWrites(seed: Record<string, string> = sampleFiles()) {
  const { fs, runner } = sampleRunner(seed);
  return { fs, runner, writes: createAgentWrites(runner, fs) };
}
