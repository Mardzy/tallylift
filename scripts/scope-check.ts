// Scope check (#66): a PR should change only the files in the Scope of the issue it closes (.claude/loop/README.md,
// Writing an issue). `.github/workflows/scope.yml` runs main's copy of this on every PR.
//
//   gh api repos/OWNER/REPO/pulls/N/files --jq '.[].filename' | PR_BODY="Closes #66" node scripts/scope-check.ts [--error]
//
// It reads the changed files on stdin and the PR body from PR_BODY, finds the issues the body closes, reads each
// one's `## Scope` section from the GitHub API (GH_TOKEN, GITHUB_REPOSITORY) and lists the files outside it.
// Warn first, then error: today it only warns (exit 0). `--error` makes an out-of-scope file fail the check; switch
// the workflow to it once a few PRs have shown the warnings are right.
//
// A Scope entry is a path in backticks: `dir/` covers everything under it, `*` matches within one path segment, and
// anything else is one file. A test file is in scope when the file it tests is. A PR that closes no issue, or an
// issue with no Scope section, has nothing to check against and passes.

import { appendFileSync, readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

/** Files any PR may change, whatever its issue says: screenshots and the change file the PR rules ask for. */
export const ALWAYS_IN_SCOPE = ['change/', 'docs/screenshots/', 'e2e/visual/__screenshots__/'];

/** Issue numbers the PR body closes (GitHub's closing keywords), in order, without repeats. */
export function closedIssues(prBody: string): number[] {
  const found = [
    ...prBody.matchAll(/\b(?:close[sd]?|fix(?:e[sd])?|resolve[sd]?)\s*:?\s*(?:[\w.-]+\/[\w.-]+)?#(\d+)\b/gi),
  ];
  return [...new Set(found.map(m => Number(m[1])))];
}

/** The paths in backticks in an issue's `## Scope` section, or null when it has none. */
export function scopeOf(body: string): string[] | null {
  const section = /^##\s+Scope\s*$([\s\S]*?)(?=^##\s|(?![\s\S]))/im.exec(body.replaceAll('\r\n', '\n'));
  if (!section) {
    return null;
  }
  const paths = [...(section[1] ?? '').matchAll(/`([^`\s]+)`/g)].map(m => (m[1] ?? '').replace(/^\.\//, ''));
  return paths.filter(p => /[./]/.test(p));
}

function matches(file: string, entry: string): boolean {
  if (entry.endsWith('/')) {
    return file.startsWith(entry);
  }
  if (entry.includes('*')) {
    const pattern = entry.split('*').map(part => part.replace(/[.+?^${}()|[\]\\]/g, '\\$&'));
    return new RegExp(`^${pattern.join('[^/]*')}$`).test(file);
  }
  return file === entry;
}

/** Is `file` inside the scope? A test (`x.test.ts`, `x.test.tsx`) counts when its subject (`x.ts`, `x.tsx`) does. */
export function inScope(file: string, scope: string[]): boolean {
  const candidates = [file];
  const test = /^(.*)\.test\.(tsx?)$/.exec(file);
  if (test) {
    candidates.push(`${test[1]}.ts`, `${test[1]}.tsx`);
  }
  return [...ALWAYS_IN_SCOPE, ...scope].some(entry => candidates.some(c => matches(c, entry)));
}

export type ScopeResult =
  | { kind: 'no-issue' }
  | { kind: 'no-scope'; issues: number[] }
  | { kind: 'checked'; issues: number[]; scope: string[]; outside: string[] };

/** Checks the files against the union of the closed issues' scopes. `bodies` maps issue number to its body. */
export function checkScope(files: string[], issues: number[], bodies: Map<number, string>): ScopeResult {
  if (issues.length === 0) {
    return { kind: 'no-issue' };
  }
  const scopes = issues.map(n => scopeOf(bodies.get(n) ?? ''));
  if (scopes.every(s => s === null)) {
    return { kind: 'no-scope', issues };
  }
  const scope = scopes.flatMap(s => s ?? []);
  return { kind: 'checked', issues, scope, outside: files.filter(f => !inScope(f, scope)) };
}

/** Markdown for the run's summary page. */
export function report(result: ScopeResult, error: boolean): string {
  const refs = (issues: number[]) => issues.map(n => `#${n}`).join(', ');
  if (result.kind === 'no-issue') {
    return 'scope: the PR body closes no issue (`Closes #N`), so there is no Scope to check against.';
  }
  if (result.kind === 'no-scope') {
    return `scope: ${refs(result.issues)} has no \`## Scope\` section, so there is nothing to check against.`;
  }
  if (result.outside.length === 0) {
    return `scope: every file is inside the Scope of ${refs(result.issues)}.`;
  }
  return [
    `scope: ${result.outside.length} file(s) are outside the Scope of ${refs(result.issues)}` +
      (error ? ':' : ' (a warning for now, see scripts/scope-check.ts):'),
    '',
    ...result.outside.map(f => `- ${f}`),
    '',
    `Scope: ${result.scope.map(s => `\`${s}\``).join(', ')}.`,
    "Move the other changes to their own issue, or ask for the issue's Scope to change.",
  ].join('\n');
}

async function issueBody(repo: string, n: number, token: string): Promise<string> {
  const res = await fetch(`https://api.github.com/repos/${repo}/issues/${n}`, {
    headers: { accept: 'application/vnd.github+json', ...(token ? { authorization: `Bearer ${token}` } : {}) },
  });
  if (res.status === 404) {
    return '';
  }
  if (!res.ok) {
    throw new Error(`GitHub API: issue #${n} returned ${res.status}`);
  }
  const issue = (await res.json()) as { body?: string | null };
  return issue.body ?? '';
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const files = readFileSync(0, 'utf8')
    .split('\n')
    .map(f => f.trim())
    .filter(Boolean);
  const error = process.argv.includes('--error');
  const issues = closedIssues(process.env.PR_BODY ?? '');
  const repo = process.env.GITHUB_REPOSITORY ?? 'Mardzy/tallylift';
  const token = process.env.GH_TOKEN ?? '';
  let result: ScopeResult | undefined;
  let text: string;
  try {
    const bodies = new Map(await Promise.all(issues.map(async n => [n, await issueBody(repo, n, token)] as const)));
    result = checkScope(files, issues, bodies);
    text = report(result, error);
  } catch (e) {
    // Warn-only means an API outage (rate limit, 5xx) never turns the check red; with --error it does.
    text = `scope: couldn't read the issue from GitHub, so nothing was checked (${String(e)}).`;
    process.exitCode = error ? 1 : 0;
  }
  console.log(text);
  if (process.env.GITHUB_STEP_SUMMARY) {
    appendFileSync(process.env.GITHUB_STEP_SUMMARY, `${text}\n`);
  }
  if (result?.kind === 'checked' && process.env.GITHUB_ACTIONS) {
    const level = error ? 'error' : 'warning';
    result.outside.forEach(f => console.log(`::${level} file=${f}::Outside the Scope of the issue this PR closes.`));
  }
  if (result) {
    process.exitCode = error && result.kind === 'checked' && result.outside.length > 0 ? 1 : 0;
  }
}
