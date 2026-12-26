// Weekly numbers for the agent loop (#68): how many agent PRs opened, merged and were reverted, how often CI failed on
// them, how many review rounds they took and how long they took to merge. The thresholds that loosen or tighten the
// loop are in docs/factory.md.
//
// An agent PR is a PR with the `agent` (now `automation/agent-pr`) label (.claude/loop/README.md). Run with `node scripts/factory-metrics.ts`
// (last 7 days) or `--days 14`; it reads GitHub through `gh api`, so `gh` must be signed in. The weekly
// `agent metrics` workflow writes the same report to its summary page.
import { execFileSync } from 'node:child_process';
import { pathToFileURL } from 'node:url';

export type AgentPr = {
  number: number;
  createdAt: string;
  mergedAt: string | null;
  closedAt: string | null;
  /** Commits on the PR whose `ci gate` check failed. */
  ciFailures: number;
  /** Published reviews with verdict `changes` (`<!-- agent-review <sha> changes -->`, .claude/loop/README.md). */
  reworkRounds: number;
};

export type Metrics = {
  since: string;
  until: string;
  opened: number;
  merged: number;
  closedUnmerged: number;
  reverted: number;
  ciFailuresPerPr: number | null;
  reworkRoundsPerPr: number | null;
  medianHoursToMerge: number | null;
};

const inWindow = (at: string | null, since: Date, until: Date) =>
  at !== null && new Date(at) >= since && new Date(at) < until;

const mean = (xs: number[]) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : null);

export function median(xs: number[]): number | null {
  if (!xs.length) return null;
  const s = [...xs].sort((a, b) => a - b);
  const mid = Math.floor(s.length / 2);
  return s.length % 2 ? (s[mid] ?? null) : ((s[mid - 1] ?? 0) + (s[mid] ?? 0)) / 2;
}

/** PR numbers a revert PR's body names: GitHub's "Reverts owner/repo#12" and auto-revert's "Reverts #12". */
export function revertedNumbers(body: string): number[] {
  return [...body.matchAll(/\bReverts (?:[\w.-]+\/[\w.-]+)?#(\d+)/g)].map(m => Number(m[1]));
}

/** Rework rounds: the PR's published reviews with verdict `changes`. */
export function changesReviews(bodies: string[]): number {
  return bodies.filter(b => /^\s*<!-- agent-review [0-9a-f]{7,40} changes -->/.test(b)).length;
}

/** `--days`: a whole number of days from 1 to 366, or undefined when it isn't one. */
export function parseDays(value: string | undefined): number | undefined {
  const days = Number(value ?? 7);
  return Number.isInteger(days) && days >= 1 && days <= 366 ? days : undefined;
}

/**
 * The week's numbers. `reverted` is the agent PR numbers reverted by a revert PR merged in the window. CI failures and
 * rework rounds are averaged over the PRs that finished (merged or closed) in the window, so a PR counts once.
 */
export function summarize(prs: AgentPr[], reverted: number[], since: Date, until: Date): Metrics {
  const finished = prs.filter(p => inWindow(p.mergedAt ?? p.closedAt, since, until));
  const merged = prs.filter(p => inWindow(p.mergedAt, since, until));
  const hours = merged.map(p => (Date.parse(p.mergedAt ?? '') - Date.parse(p.createdAt)) / 3_600_000);
  return {
    since: since.toISOString().slice(0, 10),
    until: until.toISOString().slice(0, 10),
    opened: prs.filter(p => inWindow(p.createdAt, since, until)).length,
    merged: merged.length,
    closedUnmerged: finished.filter(p => p.mergedAt === null).length,
    reverted: new Set(reverted).size,
    ciFailuresPerPr: mean(finished.map(p => p.ciFailures)),
    reworkRoundsPerPr: mean(finished.map(p => p.reworkRounds)),
    medianHoursToMerge: median(hours),
  };
}

const fmt = (n: number | null, digits = 1) => (n === null ? 'n/a' : n.toFixed(digits));

export function report(m: Metrics): string {
  return [
    `## Factory metrics, ${m.since} to ${m.until}`,
    '',
    '| Agent PRs opened | Merged | Closed unmerged | Reverted | CI failures per PR | Rework rounds per PR | Median hours to merge |',
    '|---|---|---|---|---|---|---|',
    `| ${m.opened} | ${m.merged} | ${m.closedUnmerged} | ${m.reverted} | ${fmt(m.ciFailuresPerPr)} | ${fmt(m.reworkRoundsPerPr)} | ${fmt(m.medianHoursToMerge)} |`,
    '',
    'Per-PR numbers cover agent PRs merged or closed in the window. Thresholds: docs/factory.md#thresholds.',
    '',
  ].join('\n');
}

// --- GitHub reads (not unit tested; everything above is) ---

type Pull = {
  number: number;
  title: string;
  body: string | null;
  created_at: string;
  updated_at: string;
  merged_at: string | null;
  closed_at: string | null;
  labels: { name: string }[];
};

function gh<T>(path: string): T {
  return JSON.parse(execFileSync('gh', ['api', path], { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 })) as T;
}

/** PRs updated since `since`, newest first, paging by hand. */
function recentPulls(repo: string, since: Date): Pull[] {
  const out: Pull[] = [];
  for (let page = 1; page <= 20; page++) {
    const batch = gh<Pull[]>(`repos/${repo}/pulls?state=all&sort=updated&direction=desc&per_page=100&page=${page}`);
    out.push(...batch.filter(p => new Date(p.updated_at) >= since));
    if (batch.length < 100 || batch.some(p => new Date(p.updated_at) < since)) break;
  }
  return out;
}

function ciFailures(repo: string, pr: number): number {
  const commits = gh<{ sha: string }[]>(`repos/${repo}/pulls/${pr}/commits?per_page=100`);
  return commits.filter(c => {
    const runs = gh<{ check_runs: { conclusion: string | null }[] }>(
      `repos/${repo}/commits/${c.sha}/check-runs?check_name=ci%20gate&filter=all&per_page=100`,
    ).check_runs;
    return runs.some(r => r.conclusion === 'failure');
  }).length;
}

function reworkRounds(repo: string, pr: number): number {
  const reviews = gh<{ body: string | null }[]>(`repos/${repo}/pulls/${pr}/reviews?per_page=100`);
  return changesReviews(reviews.map(r => r.body ?? ''));
}

const isAgent = (p: { labels: { name: string }[] }) =>
  p.labels.some(l => l.name === 'agent' || l.name === 'automation/agent-pr');

function collect(repo: string, since: Date, until: Date): Metrics {
  const pulls = recentPulls(repo, since);
  const agentPrs: AgentPr[] = pulls.filter(isAgent).map(p => ({
    number: p.number,
    createdAt: p.created_at,
    mergedAt: p.merged_at,
    closedAt: p.closed_at,
    ciFailures: ciFailures(repo, p.number),
    reworkRounds: reworkRounds(repo, p.number),
  }));
  const reverted = pulls
    .filter(p => inWindow(p.merged_at, since, until) && /^Revert\b/.test(p.title))
    .flatMap(p => revertedNumbers(p.body ?? ''))
    .filter(n => {
      const known = pulls.find(p => p.number === n);
      return known ? isAgent(known) : isAgent(gh<Pull>(`repos/${repo}/pulls/${n}`));
    });
  return summarize(agentPrs, reverted, since, until);
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const arg = (name: string) => {
    const i = process.argv.indexOf(name);
    return i > 0 ? process.argv[i + 1] : undefined;
  };
  const days = parseDays(arg('--days'));
  if (days === undefined) {
    console.error('--days takes a whole number of days from 1 to 366.');
    process.exit(2);
  }
  const repo = arg('--repo') ?? process.env.GITHUB_REPOSITORY ?? 'Mardzy/tallylift';
  const until = new Date();
  const since = new Date(until.getTime() - days * 86_400_000);
  console.log(report(collect(repo, since, until)));
}
