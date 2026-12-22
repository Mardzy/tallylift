// Decides whether the Storybook site needs a new build (docs/development.md#docs-site). The site carries
// `version.json` with the commit it was built from; if `main` is still at that commit there is nothing to publish.
// A manual run always builds. Node built-ins only: the job runs this before `pnpm install`.
//
// Locally: `SITE_URL=https://mardzy.github.io/tallylift/ SHA=$(git rev-parse origin/main) node scripts/storybook-stale.ts`
import { appendFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

/** Give up on the site after this long: a slow or missing site just means "build". */
export const FETCH_TIMEOUT_MS = 10_000;

/** Whether to build, given the published commit (undefined when none could be read) and the commit on main. */
export function needsBuild(published: string | undefined, sha: string, manual: boolean): boolean {
  return manual || published !== sha;
}

/** The commit the live site was built from, or undefined when the site or its version.json isn't there yet. */
export async function publishedSha(siteUrl: string, fetchFn: typeof fetch = fetch): Promise<string | undefined> {
  try {
    const res = await fetchFn(new URL('version.json', siteUrl), {
      headers: { 'Cache-Control': 'no-cache' },
      signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
    });
    if (!res.ok) return undefined;
    const body = (await res.json()) as { sha?: unknown };
    return typeof body.sha === 'string' ? body.sha : undefined;
  } catch {
    return undefined;
  }
}

async function main(): Promise<void> {
  const { SITE_URL, SHA, EVENT, GITHUB_OUTPUT } = process.env;
  if (!SITE_URL || !SHA) throw new Error('SITE_URL and SHA are required');
  const build = needsBuild(await publishedSha(SITE_URL), SHA, EVENT === 'workflow_dispatch');
  console.log(`build=${build}`);
  if (GITHUB_OUTPUT) appendFileSync(GITHUB_OUTPUT, `build=${build}\n`);
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) await main();
