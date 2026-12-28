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

/** The sample files outside the athlete's folder, or all of them, still as they were bundled. */
async function unchanged(fs: DataFs, paths: string[]): Promise<string[]> {
  const found: string[] = [];
  for (const path of paths) {
    if ((await fs.exists(path)) && (await fs.readText(path)) === sampleFiles[path]) found.push(path);
  }
  return found;
}

interface Settings extends CoachConfig {
  units?: string;
}

/** Settings that open the sample athlete must not stay when the backup, without its own, brings another athlete. */
async function withSettings(fs: DataFs, backup: BackupFile[]): Promise<BackupFile[]> {
  const id = backup.map(f => /^athletes\/([^/]+)\//.exec(f.path)?.[1]).find(Boolean);
  if (id === undefined || id.toLowerCase() === 'sam' || backup.some(f => f.path === '.coach.json')) return backup;
  let config: Settings;
  try {
    config = JSON.parse(await fs.readText('.coach.json')) as Settings;
  } catch {
    return backup;
  }
  if (config?.default_athlete !== 'sam') return backup;
  const { sam: _sample, ...others } = config.athletes ?? {};
  const athletes = { ...others, [id]: others[id] ?? { name: id } };
  return [
    ...backup,
    { path: '.coach.json', text: `${JSON.stringify({ ...config, default_athlete: id, athletes })}\n` },
  ];
}

/**
 * What a restore over the sample data writes, and which sample files it removes when the backup has none of that name.
 * With `all`, the folder is the sample data: everything of the sample athlete goes, also what was added to it. Other
 * files go only when nobody changed them. `.coach.json` is never removed: the app needs it to find an athlete.
 */
export async function replaceSample(fs: DataFs, backup: BackupFile[], all: boolean) {
  const bundled = Object.keys(sampleFiles).filter(path => path !== '.coach.json');
  const own = all ? await filesUnder(fs, SAMPLE_ATHLETE) : [];
  const paths = [...new Set([...(await unchanged(fs, bundled)), ...own])];
  const leftovers = paths.map(path => ({ path, bundled: sampleFiles[path] ?? '' }));
  return { files: all || paths.length > 0 ? await withSettings(fs, backup) : backup, leftovers };
}
