// For command tests: a runner over an in-memory copy of sample-data/, and parity helpers that show which files a
// command changed, so a test can check it changes exactly what the screen's direct store call does.
import { memoryFs } from '../store/memory-fs.ts';
import { createFsStore, type WritableStore } from '../store/fs-store.ts';
import { NAMES, SAMPLE, readTree } from '../../test/store-helpers.ts';
import { createCommandRunner, type Command, type CommandContext, type CommandInput } from './define.ts';

/** Sample data's athlete, in metric, on the day after its last log. */
export const SAMPLE_CTX: CommandContext = { athlete: 'sam', units: 'metric', today: '2026-12-12' };

/** sample-data/ as path → text. */
export const sampleFiles = (): Record<string, string> => readTree(SAMPLE);

/** A command runner over an in-memory copy of `seed` (sample-data/ by default); `fs.files` is what is "on disk". */
export function sampleRunner(seed: Record<string, string> = sampleFiles()) {
  const fs = memoryFs(seed);
  return { fs, runner: createCommandRunner(fs, NAMES) };
}

/** Files whose text differs between two snapshots: path → new text, or null when the file was removed. */
export function diffFiles(
  before: Record<string, string>,
  after: Record<string, string>,
): Record<string, string | null> {
  const out: Record<string, string | null> = {};
  for (const path of new Set([...Object.keys(before), ...Object.keys(after)])) {
    if (before[path] !== after[path]) out[path] = after[path] ?? null;
  }
  return out;
}

/** Run a command on a fresh copy of `seed`; returns its result and the files it changed. */
export async function runCommand<S extends CommandInput, T>(
  command: Command<S, T>,
  input: unknown,
  ctx: CommandContext = SAMPLE_CTX,
  seed: Record<string, string> = sampleFiles(),
) {
  const { fs, runner } = sampleRunner(seed);
  const result = await runner.run(command, ctx, input);
  return { result, changed: diffFiles(seed, fs.files) };
}

/** Do the same change straight on a store (as a screen does today) over a fresh copy of `seed`; returns the files it changed. */
export async function changedByStore(
  act: (store: WritableStore) => Promise<unknown>,
  seed: Record<string, string> = sampleFiles(),
): Promise<Record<string, string | null>> {
  const fs = memoryFs(seed);
  await act(createFsStore(fs, NAMES));
  return diffFiles(seed, fs.files);
}
