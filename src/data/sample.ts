// Fake sample data (sample-data/), bundled so a fresh install has something to show.
import type { BackupFile } from '../../lib/import-zip';
import type { DataFs } from '../../lib/store/fs-store';

const files = import.meta.glob('../../sample-data/**/*.md', {
  query: '?raw',
  import: 'default',
  eager: true,
}) as Record<string, string>;

interface CoachConfig {
  default_athlete?: string;
  athletes?: Record<string, unknown>;
}

const COACH_JSON =
  '{ "schema": 1, "units": "kg", "language": "en", "default_athlete": "sam", "athletes": { "sam": { "name": "Sam" } } }\n';

/** Relative path → text, e.g. "athletes/sam/log/2026-12-08.md". */
export const sampleFiles: Record<string, string> = {
  '.coach.json': COACH_JSON,
  ...Object.fromEntries(Object.entries(files).map(([k, v]) => [k.replace('../../sample-data/', ''), v])),
};

/**
 * A folder that was already set up (Start empty) opens another athlete: switch it to the sample's, keeping its units,
 * language and other athletes. An unreadable file is replaced with the sample's.
 */
function withSampleAthlete(text: string): string {
  const sample = JSON.parse(COACH_JSON) as CoachConfig;
  let config: CoachConfig;
  try {
    config = JSON.parse(text) as CoachConfig;
  } catch {
    return COACH_JSON;
  }
  if (config?.default_athlete === sample.default_athlete) return text;
  const athletes = { ...config?.athletes, ...sample.athletes };
  return `${JSON.stringify({ ...sample, ...config, default_athlete: sample.default_athlete, athletes }, null, 2)}\n`;
}

/**
 * Write the sample files into the data folder and open the sample athlete. Never overwrites a file that exists, apart
 * from the default athlete in `.coach.json`.
 */
export async function seed(fs: DataFs): Promise<void> {
  for (const [path, text] of Object.entries(sampleFiles)) {
    if (await fs.exists(path)) continue;
    const dir = path.split('/').slice(0, -1).join('/');
    if (dir) await fs.mkdirp(dir);
    await fs.writeText(path, text);
  }
  const current = await fs.readText('.coach.json');
  const next = withSampleAthlete(current);
  if (next !== current) await fs.writeText('.coach.json', next);
}

const SAMPLE_ATHLETE = 'athletes/sam';

async function filesUnder(fs: DataFs, dir: string): Promise<string[]> {
  const found = (await fs.list(dir)).map(name => `${dir}/${name}`);
  for (const name of await fs.listDirs(dir)) found.push(...(await filesUnder(fs, `${dir}/${name}`)));
  return found;
}

/** The sample files still as they were bundled: nothing of the person's is in them. */
async function unchanged(fs: DataFs): Promise<string[]> {
  const found: string[] = [];
  for (const [path, text] of Object.entries(sampleFiles)) {
    if ((await fs.exists(path)) && (await fs.readText(path)) === text) found.push(path);
  }
  return found;
}

/** A backup without settings must not be left pointing at the sample athlete: name the backup's own. */
async function withSettings(fs: DataFs, backup: BackupFile[]): Promise<BackupFile[]> {
  const id = backup.map(f => /^athletes\/([^/]+)\//.exec(f.path)?.[1]).find(Boolean);
  if (id === undefined || id === 'sam' || backup.some(f => f.path === '.coach.json')) return backup;
  let units = 'kg';
  try {
    units = (JSON.parse(await fs.readText('.coach.json')) as { units?: string }).units ?? units;
  } catch {
    // No readable settings here: kg, as a fresh folder has.
  }
  const config = { schema: 1, units, language: 'en', default_athlete: id, athletes: { [id]: { name: id } } };
  return [...backup, { path: '.coach.json', text: `${JSON.stringify(config)}\n` }];
}

/**
 * What a restore over the sample data writes, and which sample files it removes when the backup has none of that name.
 * With `all`, the folder is the sample data: everything of the sample athlete goes, also what was added to it. Without,
 * only files nobody changed.
 */
export async function replaceSample(fs: DataFs, backup: BackupFile[], all: boolean) {
  const leftovers = all
    ? [...new Set([...Object.keys(sampleFiles), ...(await filesUnder(fs, SAMPLE_ATHLETE))])]
    : await unchanged(fs);
  const present = await fs.exists('.coach.json');
  return { files: present && leftovers.includes('.coach.json') ? await withSettings(fs, backup) : backup, leftovers };
}
