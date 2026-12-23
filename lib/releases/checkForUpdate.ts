import { z } from 'zod';
import { compareVersions, parseVersion } from './compareVersions';

/** The one place the release lookup is spelled. `/releases/latest` is not used: it ignores pre-releases. */
export const RELEASES_URL = 'https://api.github.com/repos/Mardzy/tallylift/releases?per_page=5';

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

/** The newest non-draft release in GitHub's list, which comes newest first, or null when there is none to read. */
export function newestRelease(body: unknown): { version: string; url: string } | null {
  const parsed = releaseList.safeParse(body);
  if (!parsed.success) return null;
  for (const r of parsed.data) {
    if (r.draft || !parseVersion(r.tag_name)) continue;
    // Only ever link to this repository's own releases.
    const url = r.html_url.startsWith(RELEASES_PAGE) ? r.html_url : RELEASES_PAGE;
    return { version: r.tag_name.replace(/^v/, ''), url };
  }
  return null;
}

/** Compare the installed version with the newest release. A release that is not newer, or no release yet, is "current". */
export function decideUpdate(installed: string, body: unknown): UpdateResult {
  const newest = newestRelease(body);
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
