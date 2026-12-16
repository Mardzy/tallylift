// Fake sample data (sample-data/), bundled so a fresh install has something to show.
import type { DataFs } from '../../lib/store/fs-store';

const files = import.meta.glob('../../sample-data/**/*.md', {
  query: '?raw',
  import: 'default',
  eager: true,
}) as Record<string, string>;

const COACH_JSON =
  '{ "schema": 1, "units": "kg", "language": "en", "default_athlete": "sam", "athletes": { "sam": { "name": "Sam" } } }\n';

/** Relative path → text, e.g. "athletes/sam/log/2026-12-08.md". */
export const sampleFiles: Record<string, string> = {
  '.coach.json': COACH_JSON,
  ...Object.fromEntries(Object.entries(files).map(([k, v]) => [k.replace('../../sample-data/', ''), v])),
};

/** Write the sample files into an empty data folder. Never overwrites a file that exists. */
export async function seed(fs: DataFs): Promise<void> {
  for (const [path, text] of Object.entries(sampleFiles)) {
    if (await fs.exists(path)) continue;
    const dir = path.split('/').slice(0, -1).join('/');
    if (dir) await fs.mkdirp(dir);
    await fs.writeText(path, text);
  }
}
