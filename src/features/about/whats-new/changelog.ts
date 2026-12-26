// CHANGELOG.md, written by the release PR from the change files (docs/releasing.md, "Change files and the changelog"), bundled with the app.
const files = import.meta.glob('../../../../CHANGELOG.md', { query: '?raw', import: 'default', eager: true }) as Record<
  string,
  string
>;

export interface ReleaseEntry {
  /** The heading it sits under in the changelog: New, Fixes, Faster, Other changes. */
  group: string;
  text: string;
}

export interface Release {
  version: string;
  /** YYYY-MM-DD. */
  date: string;
  entries: ReleaseEntry[];
}

const SECTION = /^## (\S+) - (\d{4}-\d{2}-\d{2})$/;
const GROUP = /^### (.+)$/;
const BULLET = /^- (.+)$/;

/** Turn the text of CHANGELOG.md into releases, newest first as written. Lines it does not know are ignored. */
export function parseChangelog(text: string): Release[] {
  const releases: Release[] = [];
  let group = '';
  for (const line of text.split(/\r?\n/)) {
    const section = SECTION.exec(line);
    if (section) {
      releases.push({ version: section[1]!, date: section[2]!, entries: [] });
      group = '';
      continue;
    }
    const heading = GROUP.exec(line);
    if (heading) group = heading[1]!;
    const bullet = BULLET.exec(line);
    if (bullet && group) releases.at(-1)?.entries.push({ group, text: bullet[1]! });
  }
  return releases;
}

/** The releases in the bundled CHANGELOG.md; none until the first release PR has merged. */
export const bundledReleases: Release[] = parseChangelog(Object.values(files)[0] ?? '');
