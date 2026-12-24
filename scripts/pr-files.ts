// A PR's changed files and label history from the GitHub API, for the workflows that check a PR (#109, #110):
// `agent-guard.yml` (which files, and was it ever an `agent` PR) and `scope.yml` (which files). One tested copy of the
// paging, so a partial file list fails everywhere instead of passing somewhere.
//
// Node built-ins only: the jobs that run it don't `pnpm install`. Locally:
// `GH_TOKEN=$(gh auth token) GITHUB_REPOSITORY=Mardzy/tallylift PR=100 node scripts/pr-files.ts files`
// `GH_TOKEN=$(gh auth token) GITHUB_REPOSITORY=Mardzy/tallylift PR=100 node scripts/pr-files.ts ever-labelled agent automation/agent-pr`
import { pathToFileURL } from 'node:url';

/** The part of a `fetch` response this script reads. */
export type ApiResponse = { ok: boolean; status: number; json(): Promise<unknown> };
/** GETs a GitHub API path such as `repos/o/r/pulls/1/files?per_page=100&page=1`. */
export type Request = (path: string) => Promise<ApiResponse>;

export const PER_PAGE = 100;
/** GitHub lists at most 3,000 files for a PR: 30 pages of 100. */
export const FILE_PAGES = 30;
export const EVENT_PAGES = 10;

type PrFile = { filename: string; previous_filename?: string };
type IssueEvent = { event?: string; label?: { name?: string } };

async function page<T>(request: Request, path: string, n: number): Promise<T[]> {
  const url = `${path}${path.includes('?') ? '&' : '?'}per_page=${PER_PAGE}&page=${n}`;
  const res = await request(url);
  if (!res.ok) throw new Error(`GitHub API ${res.status} for ${url}`);
  const body = await res.json();
  if (!Array.isArray(body)) throw new Error(`GitHub API returned no list for ${url}`);
  return body as T[];
}

/** Every path the PR changes; a rename lists its old and new path. Throws rather than return a partial list. */
export async function listPrFiles(repo: string, pr: number, request: Request): Promise<string[]> {
  const files: string[] = [];
  for (let n = 1; n <= FILE_PAGES; n++) {
    const batch = await page<PrFile>(request, `repos/${repo}/pulls/${pr}/files`, n);
    for (const f of batch) files.push(...(f.previous_filename ? [f.filename, f.previous_filename] : [f.filename]));
    if (batch.length < PER_PAGE) return files;
  }
  throw new Error(
    `the PR changes ${FILE_PAGES * PER_PAGE} or more files, the most the API lists, so they can't all be checked`,
  );
}

/** Whether the PR was ever labelled `label`, even if the label was later removed. An API error throws. */
export async function everLabelled(repo: string, pr: number, label: string, request: Request): Promise<boolean> {
  for (let n = 1; n <= EVENT_PAGES; n++) {
    const batch = await page<IssueEvent>(request, `repos/${repo}/issues/${pr}/events`, n);
    if (batch.some(e => e.event === 'labeled' && e.label?.name === label)) return true;
    if (batch.length < PER_PAGE) return false;
  }
  return false;
}

/** Whether the PR was ever labelled any of `labels` (a label that is being renamed answers to both names). */
export async function everLabelledAny(repo: string, pr: number, labels: string[], request: Request): Promise<boolean> {
  for (const label of labels) if (await everLabelled(repo, pr, label, request)) return true;
  return false;
}

/** A `Request` that calls api.github.com with `token`. */
export function githubRequest(token: string, fetchFn: typeof fetch = fetch): Request {
  return path =>
    fetchFn(`https://api.github.com/${path}`, {
      headers: {
        Accept: 'application/vnd.github+json',
        Authorization: `Bearer ${token}`,
        'X-GitHub-Api-Version': '2022-11-28',
        'User-Agent': 'tallylift-pr-files',
      },
    });
}

/** Runs one CLI command and returns what to print. Throws on bad input or an API error. */
export async function run(args: string[], env: Record<string, string | undefined>, request: Request): Promise<string> {
  const repo = env.GITHUB_REPOSITORY ?? '';
  const pr = Number(env.PR);
  if (!/^[\w.-]+\/[\w.-]+$/.test(repo)) throw new Error('GITHUB_REPOSITORY must be owner/name');
  if (!Number.isInteger(pr) || pr <= 0) throw new Error('PR must be a pull request number');
  const [command, ...labels] = args;
  const label = labels[0];
  if (command === 'files') return (await listPrFiles(repo, pr, request)).join('\n');
  if (command === 'ever-labelled' && label) return String(await everLabelledAny(repo, pr, labels, request));
  throw new Error('usage: node scripts/pr-files.ts files | ever-labelled <label> [<label>...]');
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const token = process.env.GH_TOKEN ?? '';
  try {
    if (!token) throw new Error('GH_TOKEN is not set');
    const out = await run(process.argv.slice(2), process.env, githubRequest(token));
    if (out) console.log(out);
  } catch (error) {
    console.error(`pr-files: ${error instanceof Error ? error.message : String(error)}`);
    process.exitCode = 1;
  }
}
