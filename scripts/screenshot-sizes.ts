// The two decisions of `screenshots.yml` (#109, #113): which sizes to remake, and the table of what changed in the
// baselines commit. The workflow only wires them: env in, `$GITHUB_OUTPUT` / `$GITHUB_STEP_SUMMARY` out.
//
// Node built-ins only: the jobs that run it don't `pnpm install`. The workflow runs the copy on the default branch
// (a PR branch made before this script existed doesn't have it) and points SIZES_FILE at the branch's own
// e2e/visual/sizes.ts, so a new size needs no change here. Locally:
// `WANTED="phone laptop" node scripts/screenshot-sizes.ts pick`
// `WANTED=rest SCREENS=@train node scripts/screenshot-sizes.ts pick`
// `SIZES="phone laptop" node scripts/screenshot-sizes.ts summary` (after a commit that changed baselines)
import { execFileSync } from 'node:child_process';
import { appendFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

/** The size left out of `rest`: phone, which takes every screen. */
export const GATED_SIZE = 'phone';
export const SIZES_FILE = 'e2e/visual/sizes.ts';
/** Where the baselines of one size live. */
export const baselineDir = (size: string) => `e2e/visual/__screenshots__/${size}/`;

export type PickError = { code: 'fresh-with-screens' } | { code: 'unknown-size'; size: string } | { code: 'no-sizes' };
export type Pick = { ok: true; sizes: string[] } | ({ ok: false } & PickError);

/**
 * The sizes to remake. `wanted` is space-separated sizes, `rest` (all but phone) or `all`. `fresh` empties each size's
 * folder, so remaking only some screens of it would leave the rest missing: that pair is refused.
 */
export function pickSizes(
  wanted: string,
  all: string[],
  opts: { fresh?: boolean; screens?: string | undefined } = {},
): Pick {
  if (opts.fresh && opts.screens) return { ok: false, code: 'fresh-with-screens' };
  const keyword = wanted.trim();
  const picked =
    keyword === 'all'
      ? all
      : keyword === 'rest'
        ? all.filter(s => s !== GATED_SIZE)
        : keyword.split(/\s+/).filter(Boolean);
  const unknown = picked.find(s => !all.includes(s));
  if (unknown !== undefined) return { ok: false, code: 'unknown-size', size: unknown };
  if (picked.length === 0) return { ok: false, code: 'no-sizes' };
  return { ok: true, sizes: [...new Set(picked)] };
}

/** The `::error::` line GitHub shows for a refused pick. */
export function errorMessage(error: PickError, all: string[]): string {
  if (error.code === 'fresh-with-screens') {
    return '::error::"fresh" remakes every screen of a size: leave "screens" empty, or untick "fresh".';
  }
  if (error.code === 'unknown-size') return `::error::Unknown size "${error.size}". Sizes: ${all.join(' ')}`;
  return `::error::No size picked. Sizes: ${all.join(' ')}, or "rest" or "all".`;
}

/**
 * The markdown table of added, changed and removed baselines per size, from `git show --name-status --format= HEAD`
 * (read with `core.quotePath=false`; lines of `A<TAB>path`, `M<TAB>path`, `D<TAB>path`). Renames and copies are not counted, as before.
 */
export function summaryTable(sizes: string[], nameStatus: string): string {
  // git quotes a path with odd characters (`"a b.png"`); the CLI asks for plain paths, this covers what is left.
  const lines = nameStatus.split('\n').map(l => l.split('\t').map(f => f.replace(/^"/, '')));
  const count = (size: string, status: string) =>
    lines.filter(([s, path]) => s === status && path?.startsWith(baselineDir(size))).length;
  return [
    '| Size | Added | Changed | Removed |',
    '|---|---|---|---|',
    ...sizes.map(s => `| ${s} | ${count(s, 'A')} | ${count(s, 'M')} | ${count(s, 'D')} |`),
  ].join('\n');
}

/** The names in `SIZES` of the sizes module at `file`, in declaration order. */
export async function readSizes(file: string = SIZES_FILE): Promise<string[]> {
  const mod = (await import(pathToFileURL(resolve(file)).href)) as { SIZES: Record<string, unknown> };
  return Object.keys(mod.SIZES);
}

type Env = Record<string, string | undefined>;

/** Runs one CLI command. `out` is for `$GITHUB_OUTPUT`, `print` for the log or the step summary; `code` is the exit code. */
export async function run(
  command: string | undefined,
  env: Env,
  git: (args: string[]) => string,
): Promise<{ out?: string; print: string[]; code: number }> {
  if (command === 'pick') {
    const all = await readSizes(env.SIZES_FILE || SIZES_FILE);
    const picked = pickSizes(env.WANTED || GATED_SIZE, all, { fresh: env.FRESH === 'true', screens: env.SCREENS });
    if (!picked.ok) return { print: [errorMessage(picked, all)], code: 1 };
    return { out: `sizes=${JSON.stringify(picked.sizes)}`, print: [], code: 0 };
  }
  if (command === 'summary') {
    const sizes = (env.SIZES ?? '').split(/\s+/).filter(Boolean);
    return {
      print: [summaryTable(sizes, git(['-c', 'core.quotePath=false', 'show', '--name-status', '--format=', 'HEAD']))],
      code: 0,
    };
  }
  return { print: ['usage: node scripts/screenshot-sizes.ts pick | summary'], code: 2 };
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const git = (args: string[]) => execFileSync('git', args, { encoding: 'utf8' });
  const result = await run(process.argv[2], process.env, git);
  if (result.out !== undefined) {
    if (process.env.GITHUB_OUTPUT) appendFileSync(process.env.GITHUB_OUTPUT, `${result.out}\n`);
    else console.log(result.out);
  }
  for (const line of result.print) console.log(line);
  process.exitCode = result.code;
}
