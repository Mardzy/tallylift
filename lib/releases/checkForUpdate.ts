import { z } from 'zod';
import { compareVersions, parseVersion } from './compareVersions';

/** The one place the release lookup is spelled. `/releases/latest` is not used: it ignores pre-releases. */
// 20, not a handful: betas are created between stable releases, and the list is ordered by creation, not by version.
export const RELEASES_URL = 'https://api.github.com/repos/Mardzy/tallylift/releases?per_page=20';

const RELEASES_PAGE = 'https://github.com/Mardzy/tallylift/releases/';

/** Why the check failed. A code, never a sentence: the screen words it. */
export type UpdateErrorCode = 'offline' | 'rate-limited' | 'failed';

export class UpdateCheckError extends Error {
  constructor(readonly code: UpdateErrorCode) {
    super(code);
  }
}

export type UpdateResult =
  { status: 'current'; version: string } | { status: 'available'; version: string; url: string };

const releaseList = z.array(z.object({ tag_name: z.string(), html_url: z.string(), draft: z.boolean().optional() }));

/**
 * The highest-versioned non-draft release in GitHub's list (which is ordered by creation, not by version, so a backport
 * tag made later must not hide a newer minor), or null when there is none to read. A pre-release tag (`-rc.1`) counts
 * only when `includePre` is true, which is when the installed build is itself one.
 */
export function newestRelease(body: unknown, includePre = true): { version: string; url: string } | null {
  const parsed = releaseList.safeParse(body);
  if (!parsed.success) return null;
  let best: { version: string; url: string } | null = null;
  for (const r of parsed.data) {
    const v = parseVersion(r.tag_name);
    if (r.draft || !v || (v.pre.length > 0 && !includePre)) continue;
    const version = r.tag_name.replace(/^v/, '');
    if (best && (compareVersions(version, best.version) ?? 0) <= 0) continue;
    // Only ever link to this repository's own releases.
    best = { version, url: r.html_url.startsWith(RELEASES_PAGE) ? r.html_url : RELEASES_PAGE };
  }
  return best;
}

/** Compare the installed version with the newest release. A release that is not newer, or no release yet, is "current". */
export function decideUpdate(installed: string, body: unknown): UpdateResult {
  const newest = newestRelease(body, (parseVersion(installed)?.pre.length ?? 0) > 0);
  const cmp = newest ? compareVersions(newest.version, installed) : null;
  return newest && cmp !== null && cmp > 0
    ? { status: 'available', version: newest.version, url: newest.url }
    : { status: 'current', version: installed };
}

/** Ask GitHub for the public releases. Nothing but the request is sent. Throws `UpdateCheckError`. */
export async function checkForUpdate(
  installed: string,
  fetchFn: typeof fetch = (...a) => fetch(...a),
): Promise<UpdateResult> {
  let res: Response;
  try {
    res = await fetchFn(RELEASES_URL, {
      headers: { Accept: 'application/vnd.github+json', 'X-GitHub-Api-Version': '2022-11-28' },
      cache: 'no-store',
      credentials: 'omit',
    });
  } catch {
    throw new UpdateCheckError('offline');
  }
  if (res.status === 403 || res.status === 429) throw new UpdateCheckError('rate-limited');
  if (!res.ok) throw new UpdateCheckError('failed');
  let body: unknown;
  try {
    body = await res.json();
  } catch {
    throw new UpdateCheckError('failed');
  }
  if (!Array.isArray(body)) throw new UpdateCheckError('failed');
  return decideUpdate(installed, body);
}
