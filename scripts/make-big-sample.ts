// Made-up data folder for the performance check (#312): two years of training, four sessions a week, eight exercises a
// session, a weekly review (named year-Wnn by a simple count of weeks, not ISO weeks: nothing parses the name). Nothing here is real training data. Same output every run (seeded), so budgets stay comparable.
//
//   node scripts/make-big-sample.ts <dir>   write the folder to <dir> (for the coach plugin or the desktop app)
//   import { makeBigSample }                the same files as a path → text map (e2e seeds the browser demo with it)
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

export interface BigSampleOptions {
  /** Athlete ids; each gets its own program, logs and reviews. The first one is the default athlete. */
  athletes?: string[];
  /** The last day with a logged session (default 2026-12-22, the day before the performance check). */
  last?: string;
  /** How many weeks back from `last` (default 104, two years). */
  weeks?: number;
}

const SESSIONS = ['Upper A', 'Lower A', 'Upper B', 'Lower B'] as const;
/** Monday, Tuesday, Thursday and Friday (days after the week's Monday). */
const TRAINING_DAYS = [0, 1, 3, 4];
const PER_SESSION = 8;
const DAY_MS = 86_400_000;

/** A small seeded random number generator, so the folder is the same on every run. */
function random(seed: number): () => number {
  let s = seed;
  return () => {
    s = (s * 1664525 + 1013904223) % 2 ** 32; // a linear congruential generator: the products stay under 2^53
    return s / 2 ** 32;
  };
}

const iso = (ms: number) => new Date(ms).toISOString().slice(0, 10);

/** Names the app already knows (exercises.json), so the library and the logs agree: those whose key is their name. */
function knownExercises(count: number): string[] {
  const path = join(dirname(fileURLToPath(import.meta.url)), '..', 'exercises.json');
  const all = JSON.parse(readFileSync(path, 'utf8')) as Record<string, { name: string }>;
  return Object.keys(all)
    .filter(key => all[key]!.name === key)
    .sort()
    .slice(0, count);
}

/** The folder as a path → text map. */
export function makeBigSample(options: BigSampleOptions = {}): Record<string, string> {
  const athletes = options.athletes ?? ['sam'];
  const weeks = options.weeks ?? 104;
  const last = Date.parse(`${options.last ?? '2026-12-22'}T00:00:00Z`);
  const pool = knownExercises(SESSIONS.length * PER_SESSION);
  const files: Record<string, string> = {
    '.coach.json': `${JSON.stringify({
      schema: 1,
      units: 'kg',
      language: 'en',
      default_athlete: athletes[0],
      athletes: Object.fromEntries(athletes.map(a => [a, { name: a }])),
    })}\n`,
    'exercises.md': `| Exercise | Aliases | Equipment | Muscles | Main |\n|---|---|---|---|---|\n${pool
      .map((name, i) => `| ${name} | | cable | back | ${i % PER_SESSION < 2 ? 'yes' : 'no'} |`)
      .join('\n')}\n`,
  };

  athletes.forEach((athlete, a) => {
    const rand = random(312 + a);
    const base = pool.map(() => 10 + Math.round(rand() * 10) * 2.5);
    const root = `athletes/${athlete}`;
    const sessionTable = (s: number) =>
      pool
        .slice(s * PER_SESSION, (s + 1) * PER_SESSION)
        .map(name => `| ${name} | 3 x 6–10 | 9 | |`)
        .join('\n');
    files[`${root}/program.md`] = [
      `# Program: ${athlete}'s four-day split`,
      '',
      'Made-up data for the performance check.',
      '',
      '## Meta',
      '- methodology: Double progression, 6–10 clean reps',
      `- rotation: ${SESSIONS.join(' → ')}`,
      '',
      '## Sessions',
      ...SESSIONS.flatMap((name, s) => [
        '',
        `### ${name}`,
        '',
        '| Exercise | Sets x Reps | Target RPE | Notes |',
        '|---|---|---|---|',
        sessionTable(s),
      ]),
      '',
      '## Deload rules',
      '- Reactive, never scheduled.',
      '',
    ].join('\n');

    const firstMonday = last - ((new Date(last).getUTCDay() + 6) % 7) * DAY_MS - (weeks - 1) * 7 * DAY_MS;
    for (let w = 0; w < weeks; w++) {
      for (const [d, offset] of TRAINING_DAYS.entries()) {
        const date = iso(firstMonday + (w * 7 + offset) * DAY_MS);
        if (Date.parse(`${date}T00:00:00Z`) > last) continue;
        const s = (w * TRAINING_DAYS.length + d) % SESSIONS.length;
        const lines = pool.slice(s * PER_SESSION, (s + 1) * PER_SESSION).map((name, i) => {
          const load = base[s * PER_SESSION + i]! + Math.floor(w / 6) * 2.5;
          const plan = `${load} x 8+, ${load} x 8, ${load - 5} x AMRAP`;
          const done = [10, 9, 8].map(r => `${load}x${r - Math.floor(rand() * 3)}`).join(', ');
          return { plan: `- ${name}: ${plan}`, actual: `- ${name}: ${done}` };
        });
        files[`${root}/log/${date}.md`] = [
          '---',
          `date: ${date}`,
          `session: ${SESSIONS[s]}`,
          'status: done',
          '---',
          '',
          '## Plan',
          ...lines.map(l => l.plan),
          '',
          '## Actual',
          ...lines.map(l => l.actual),
          '',
        ].join('\n');
      }
      const from = iso(firstMonday + w * 7 * DAY_MS);
      const to = iso(firstMonday + (w * 7 + 6) * DAY_MS);
      if (Date.parse(`${to}T00:00:00Z`) > last + 6 * DAY_MS) continue;
      const week = `${from.slice(0, 4)}-W${String(Math.floor((Date.parse(`${from}T00:00:00Z`) - Date.parse(`${from.slice(0, 4)}-01-01T00:00:00Z`)) / (7 * DAY_MS)) + 1).padStart(2, '0')}`;
      files[`${root}/reviews/${week}.md`] = [
        '---',
        `from: ${from}`,
        `to: ${to}`,
        '---',
        `# ${athlete}, review, ${from} to ${to}`,
        '',
        '## Analysis',
        'Four sessions, all finished as planned. Made-up text for the performance check.',
        '',
        '- Grew: the first set of the main lifts went up one rep.',
        '- Flat: the last set moved by one rep either way.',
        '',
        '## Proposals',
        '1. [point] Keep every load for another week',
        '   - Why: the reps are still climbing.',
        '   - Decision: applied',
        '',
      ].join('\n');
    }
  });
  return files;
}

// `node scripts/make-big-sample.ts <dir>`: write the folder to disk.
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const dir = process.argv[2];
  if (!dir) {
    console.error('Usage: node scripts/make-big-sample.ts <dir>');
    process.exitCode = 1;
  } else {
    const files = makeBigSample();
    for (const [path, text] of Object.entries(files)) {
      mkdirSync(dirname(join(dir, path)), { recursive: true });
      writeFileSync(join(dir, path), text);
    }
    console.log(`Wrote ${Object.keys(files).length} files to ${dir}`);
  }
}
