// The logic of `.github/workflows/screenshots.yml` that used to be bash (#113, part of #109): which sizes to remake,
// and the table of what was committed. `pick` runs in the workflow's first job and `summary` after the commit.
//
// Node built-ins only: the jobs that run it don't `pnpm install`. Locally:
// `WANTED="phone laptop" node scripts/screenshot-sizes.ts pick` (add `GITHUB_OUTPUT=/dev/stdout` to see the output)
// `SIZES="phone laptop" node scripts/screenshot-sizes.ts summary` (after a commit that changed baselines)
import { execFileSync } from 'node:child_process';
import { appendFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { SIZES } from '../e2e/visual/sizes.ts';

export type PickOptions = { fresh?: boolean; screens?: string };
export type PickResult =
  { sizes: string[] } | { error: 'fresh-with-screens' } | { error: 'unknown-size'; size: string };

/**
 * The sizes to remake. `wanted` is `all` or space-separated names; `all` is every size the visual test runs at.
 * `fresh` empties a whole size folder, so combining it with `screens` would leave the other screens missing.
 */
export function pickSizes(
  wanted: string,
  all: string[],
  { fresh = false, screens = '' }: PickOptions = {},
): PickResult {
  if (fresh && screens !== '') return { error: 'fresh-with-screens' };
  const names = wanted.trim().split(/\s+/).filter(Boolean);
  if (names.length === 0 || (names.length === 1 && names[0] === 'all')) return { sizes: all };
  const unknown = names.find(name => !all.includes(name));
  return unknown === undefined ? { sizes: names } : { error: 'unknown-size', size: unknown };
}

/** The `::error::` line for a bad input, worded as the workflow always has. */
export function errorMessage(result: Exclude<PickResult, { sizes: string[] }>, all: string[]): string {
  return result.error === 'fresh-with-screens'
    ? '::error::"fresh" remakes every screen of a size: leave "screens" empty, or untick "fresh".'
    : `::error::Unknown size "${result.size}". Sizes: ${all.join(' ')}`;
}

/**
 * The markdown table of added, changed and removed baselines per size. `nameStatus` maps a size to the output of
 * `git show --name-status --format= HEAD -- e2e/visual/__screenshots__/<size>/` (lines such as `M\t<path>`).
 */
export function summaryTable(sizes: string[], nameStatus: Record<string, string>): string {
  const count = (lines: string[], letter: string) => lines.filter(line => line.startsWith(letter)).length;
  const rows = sizes.map(size => {
    const lines = (nameStatus[size] ?? '').split('\n');
    return `| ${size} | ${count(lines, 'A')} | ${count(lines, 'M')} | ${count(lines, 'D')} |`;
  });
  return ['| Size | Added | Changed | Removed |', '|---|---|---|---|', ...rows].join('\n');
}

function gitNameStatus(size: string): string {
  return execFileSync(
    'git',
    ['show', '--name-status', '--format=', 'HEAD', '--', `e2e/visual/__screenshots__/${size}/`],
    { encoding: 'utf8' },
  );
}

/** Runs one CLI command and returns what to print. `pick` also appends `sizes=<json>` to `$GITHUB_OUTPUT`. */
export function run(args: string[], env: Record<string, string | undefined>): { out: string; failed: boolean } {
  const all = Object.keys(SIZES);
  const [command] = args;
  if (command === 'pick') {
    const result = pickSizes(env.WANTED ?? 'all', all, { fresh: env.FRESH === 'true', screens: env.SCREENS ?? '' });
    if (!('sizes' in result)) return { out: errorMessage(result, all), failed: true };
    const line = `sizes=${JSON.stringify(result.sizes)}\n`;
    if (env.GITHUB_OUTPUT) appendFileSync(env.GITHUB_OUTPUT, line);
    else process.stdout.write(line);
    return { out: '', failed: false };
  }
  if (command === 'summary') {
    const sizes = (env.SIZES ?? '').split(/\s+/).filter(Boolean);
    const nameStatus = Object.fromEntries(sizes.map(size => [size, gitNameStatus(size)]));
    return { out: summaryTable(sizes, nameStatus), failed: false };
  }
  throw new Error('usage: node scripts/screenshot-sizes.ts pick | summary');
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  try {
    const { out, failed } = run(process.argv.slice(2), process.env);
    if (out) console.log(out);
    process.exitCode = failed ? 1 : 0;
  } catch (error) {
    console.error(`screenshot-sizes: ${error instanceof Error ? error.message : String(error)}`);
    process.exitCode = 1;
  }
}
