// Fake sample data (sample-data/), bundled so a fresh install has something to show.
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
