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

/**
 * Turn the text of CHANGELOG.md into releases, newest first as written. Lines it does not know are ignored, and so is
 * everything under a `##` heading that is not a release (such as "Unreleased"). A release with no entries is left out.
 */
export function parseChangelog(text: string): Release[] {
  const releases: Release[] = [];
  let current: Release | undefined;
  let group = '';
  for (const line of text.split(/\r?\n/)) {
    if (line.startsWith('## ')) {
      const section = SECTION.exec(line);
      current = section ? { version: section[1]!, date: section[2]!, entries: [] } : undefined;
      if (current) releases.push(current);
      group = '';
      continue;
    }
    const heading = GROUP.exec(line);
    if (heading) group = heading[1]!;
    const bullet = BULLET.exec(line);
    if (current && bullet && group) current.entries.push({ group, text: bullet[1]! });
  }
  return releases.filter(r => r.entries.length > 0);
}

/** The releases in the bundled CHANGELOG.md; none until the first release PR has merged. */
export const bundledReleases: Release[] = parseChangelog(Object.values(files)[0] ?? '');
