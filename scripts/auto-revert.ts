// Revert first, fix later (#65, #112): the decisions and text behind `.github/workflows/auto-revert.yml`'s `revert` job.
// When `check` fails twice on a push to main, the job asks this script whether to revert that commit, reverts it on a
// `revert/<short sha>` branch, opens the revert PR and comments on the original PR. The workflow runs main's copy,
// only after a red push, so the pure functions below are tested in `test/auto-revert.test.ts` instead.
//
// Each workflow step runs one command; `git` and the GitHub API are thin calls around the pure functions:
//   decide         gather the facts and print the step outputs (skip, branch, short, pr, author, subject)
//   revert         make the revert commit on the branch and push it, or print `conflict=true`
//   open-pr        open the labelled revert PR, start `check` on it and comment on the original PR
//   tell-conflict  ask the original PR's author to fix main by hand
// With no command it runs them all in order. Outputs go to stdout and to `$GITHUB_OUTPUT`, summaries to
// `$GITHUB_STEP_SUMMARY`, when those are set.
//
// Node built-ins only: the job doesn't `pnpm install`. Locally, a dry run changes nothing and prints what it would do:
// `GITHUB_REPOSITORY=Mardzy/tallylift node scripts/auto-revert.ts --dry-run --sha $(git rev-parse origin/main)`
// (uses `GH_TOKEN` if set, otherwise the `gh` CLI's login).
import { execFileSync } from 'node:child_process';
import { appendFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

/** The facts `decide` needs, gathered from `git` and the GitHub API. */
export type Facts = {
  sha: string;
  /** The commit is still an ancestor of main. */
  onMain: boolean;
  /** Its subject line, when it is on main. */
  subject: string;
  /**
   * Head of the latest run of the whole of `check` on main that passed, if any. Only a run started by hand
   * (`workflow_dispatch`) counts: a push runs only what its own files reach, so it may skip what failed (#1020).
   */
  greenSha: string;
  /** That green commit has the failing commit in its history. */
  greenContains: boolean;
  /** `revert/<short>` already exists on the remote. */
  branchExists: boolean;
};

export type Decision = { revert: true; branch: string; short: string } | { revert: false; reason: string };

/** The merged PR a commit came from. */
export type Origin = { pr: string; author: string };

export const shortSha = (sha: string): string => sha.slice(0, 7);
export const revertBranch = (sha: string): string => `revert/${shortSha(sha)}`;

/** Whether to revert, or why not. The checks run in the workflow's order; the first that matches wins. */
export function decide(facts: Facts): Decision {
  const short = shortSha(facts.sha);
  const branch = revertBranch(facts.sha);
  if (!facts.onMain) return { revert: false, reason: `${short} is no longer on main.` };
  if (facts.subject.startsWith('Revert')) {
    return { revert: false, reason: `${short} is itself a revert; a human looks at it.` };
  }
  if (facts.greenSha && facts.greenSha !== facts.sha && facts.greenContains) {
    return {
      revert: false,
      reason: `a later commit (${shortSha(facts.greenSha)}) already passed the whole of check on main.`,
    };
  }
  if (facts.branchExists) return { revert: false, reason: `branch ${branch} already exists.` };
  return { revert: true, branch, short };
}

/** `git revert` arguments: a merge commit is reverted against its first parent, main. Never more than one commit. */
export function revertArgs(parentCount: number): string[] {
  return parentCount > 1 ? ['-m', '1'] : [];
}

const mention = (author: string): string => (author ? `@${author} ` : '');

export type PrText = Origin & { sha: string; subject: string; runUrl: string };

export const revertPrTitle = (subject: string): string => `Revert "${subject}"`;

export function revertPrBody({ sha, subject, runUrl, pr, author }: PrText): string {
  const origin = pr ? `#${pr}` : `commit ${shortSha(sha)}`;
  return [
    `Reverts ${origin} (${subject}) because \`check\` failed on \`main\` twice for ${sha}, the second time on a re-run: ${runUrl}`,
    `${mention(author)}main is red, so this puts it back to the last commit before yours. Fix forward on a new PR that re-applies the change.`,
    'This PR goes through CI like any other; a human merges it.',
    'Opened by `.github/workflows/auto-revert.yml`.',
  ].join('\n\n');
}

export function originalPrComment({ author, runUrl, url }: { author: string; runUrl: string; url: string }): string {
  return `${mention(author)}\`check\` failed on \`main\` after this merged, and again on a re-run (${runUrl}). Revert PR: ${url}`;
}

export function conflictComment({ author, runUrl }: { author: string; runUrl: string }): string {
  return `${mention(author)}\`check\` failed on \`main\` after this merged, and again on a re-run (${runUrl}). An automatic revert conflicts with later commits, so main needs a fix by hand.`;
}

export const conflictSummary = (sha: string): string =>
  `The revert of ${shortSha(sha)} conflicts with later commits; no PR opened.`;

// ---- Side effects: thin calls, injectable so tests never touch git or the network. ----

/** The part of a `fetch` response this script reads. */
export type ApiResponse = { ok: boolean; status: number; json(): Promise<unknown> };
/** Calls a GitHub API path such as `repos/o/r/pulls`, with a JSON body for writes. */
export type Request = (method: 'GET' | 'POST', path: string, body?: unknown) => Promise<ApiResponse>;
/** Runs `git` with `args`: returns stdout, or throws when git exits non-zero. */
export type Git = (args: string[]) => string;

export type Context = {
  repo: string;
  sha: string;
  runUrl: string;
  dryRun: boolean;
  git: Git;
  request: Request;
  /** A step output, `key=value`. */
  output: (key: string, value: string) => void;
  /** A line for the job summary. */
  summary: (line: string) => void;
  /** A line for the log only (dry-run plans). */
  log: (line: string) => void;
};

const succeeds = (git: Git, args: string[]): boolean => {
  try {
    git(args);
    return true;
  } catch {
    return false;
  }
};

async function api<T>(ctx: Context, method: 'GET' | 'POST', path: string, body?: unknown): Promise<T> {
  const res = await ctx.request(method, path, body);
  if (!res.ok) throw new Error(`GitHub API ${res.status} for ${method} ${path}`);
  return (await res.json()) as T;
}

/** Facts from `git` (HEAD is main) and the GitHub API. */
export async function gatherFacts(ctx: Context): Promise<Facts> {
  const { sha, git } = ctx;
  const onMain = succeeds(git, ['merge-base', '--is-ancestor', sha, 'HEAD']);
  const subject = onMain ? git(['log', '-1', '--format=%s', sha]).trim() : '';
  const runs = await api<{ workflow_runs?: { head_sha?: string }[] }>(
    ctx,
    'GET',
    `repos/${ctx.repo}/actions/workflows/check.yml/runs?branch=main&event=workflow_dispatch&status=success&per_page=1`,
  );
  const greenSha = runs.workflow_runs?.[0]?.head_sha ?? '';
  const greenContains = greenSha !== '' && succeeds(git, ['merge-base', '--is-ancestor', sha, greenSha]);
  const branchExists = succeeds(git, ['ls-remote', '--exit-code', '--heads', 'origin', revertBranch(sha)]);
  return { sha, onMain, subject, greenSha, greenContains, branchExists };
}

/** The merged PR that brought `sha` to main, or empty strings when there is none. */
export async function findOrigin(ctx: Context): Promise<Origin> {
  type Pull = { number: number; merged_at: string | null; user?: { login?: string } };
  const pulls = await api<Pull[]>(ctx, 'GET', `repos/${ctx.repo}/commits/${ctx.sha}/pulls`);
  const merged = pulls.find(p => p.merged_at !== null);
  return merged ? { pr: String(merged.number), author: merged.user?.login ?? '' } : { pr: '', author: '' };
}

export type Decided = { revert: false } | ({ revert: true; branch: string; subject: string } & Origin);

/** Step `decide`. */
export async function stepDecide(ctx: Context): Promise<Decided> {
  const facts = await gatherFacts(ctx);
  const decision = decide(facts);
  if (!decision.revert) {
    ctx.output('skip', 'true');
    ctx.summary(`Not reverting: ${decision.reason}`);
    return { revert: false };
  }
  const origin = await findOrigin(ctx);
  ctx.output('branch', decision.branch);
  ctx.output('short', decision.short);
  ctx.output('pr', origin.pr);
  ctx.output('author', origin.author);
  ctx.output('subject', facts.subject);
  return { revert: true, branch: decision.branch, subject: facts.subject, ...origin };
}

/** Step `revert`: the revert commit on `revert/<short>`, pushed. Returns false on a conflict (nothing pushed). */
export function stepRevert(ctx: Context): boolean {
  const { git, sha } = ctx;
  const branch = revertBranch(sha);
  const parents = git(['rev-list', '--parents', '-n', '1', sha]).trim().split(/\s+/).length - 1;
  const args = ['revert', '--no-edit', ...revertArgs(parents), sha];
  if (ctx.dryRun) {
    ctx.log(`would run: git switch -c ${branch}`);
    ctx.log(`would run: git ${args.join(' ')}`);
    ctx.log(`would run: git push origin HEAD:refs/heads/${branch}`);
    return true;
  }
  git(['config', 'user.name', 'github-actions[bot]']);
  git(['config', 'user.email', '41898282+github-actions[bot]@users.noreply.github.com']);
  git(['switch', '-c', branch]);
  if (!succeeds(git, args)) {
    succeeds(git, ['revert', '--abort']);
    ctx.output('conflict', 'true');
    ctx.summary(conflictSummary(sha));
    return false;
  }
  git(['push', 'origin', `HEAD:refs/heads/${branch}`]);
  return true;
}

/** Step `open-pr`. */
export async function stepOpenPr(ctx: Context, text: { subject: string } & Origin): Promise<void> {
  const { repo, sha, runUrl } = ctx;
  const branch = revertBranch(sha);
  const title = revertPrTitle(text.subject);
  const body = revertPrBody({ ...text, sha, runUrl });
  if (ctx.dryRun) {
    ctx.log(`would open PR ${branch} -> main, labelled kind/revert: ${title}\n${body}`);
    ctx.log(`would start check.yml on ${branch}`);
    if (text.pr) ctx.log(`would comment on #${text.pr}: ${originalPrComment({ ...text, runUrl, url: '<revert PR>' })}`);
    return;
  }
  // 422 means the label exists already; any other failure stops here rather than open an unlabelled PR.
  const label = await ctx.request('POST', `repos/${repo}/labels`, {
    name: 'kind/revert',
    color: 'B60205',
    description: 'Automatic revert of a commit that broke main',
  });
  if (!label.ok && label.status !== 422) throw new Error(`GitHub API ${label.status} creating the revert label`);
  const pull = await api<{ number: number; html_url: string }>(ctx, 'POST', `repos/${repo}/pulls`, {
    title,
    head: branch,
    base: 'main',
    body,
  });
  await api(ctx, 'POST', `repos/${repo}/issues/${pull.number}/labels`, { labels: ['kind/revert'] });
  // A PR opened with GITHUB_TOKEN doesn't start workflows; a dispatch does, and its checks land on the PR's head
  // commit, which is what the ruleset looks at. The dispatch answers 204 with no body.
  const dispatch = await ctx.request('POST', `repos/${repo}/actions/workflows/check.yml/dispatches`, { ref: branch });
  if (!dispatch.ok) throw new Error(`GitHub API ${dispatch.status} starting check on ${branch}`);
  if (text.pr) {
    await api(ctx, 'POST', `repos/${repo}/issues/${text.pr}/comments`, {
      body: originalPrComment({ author: text.author, runUrl, url: pull.html_url }),
    });
  }
  ctx.summary(`Opened ${pull.html_url}`);
}

/** Step `tell-conflict`: only when the commit came from a merged PR. */
export async function stepTellConflict(ctx: Context, origin: Origin): Promise<void> {
  if (!origin.pr) return;
  const body = conflictComment({ author: origin.author, runUrl: ctx.runUrl });
  if (ctx.dryRun) {
    ctx.log(`would comment on #${origin.pr}: ${body}`);
    return;
  }
  await api(ctx, 'POST', `repos/${ctx.repo}/issues/${origin.pr}/comments`, { body });
}

export const STEPS = ['decide', 'revert', 'open-pr', 'tell-conflict'] as const;
export type Step = (typeof STEPS)[number];

export type Args = { step: Step | 'all'; sha: string; dryRun: boolean };

export function parseArgs(argv: string[], env: Record<string, string | undefined>): Args {
  let step: Step | 'all' = 'all';
  let sha = env.SHA ?? '';
  let dryRun = false;
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i] ?? '';
    if (arg === '--dry-run') dryRun = true;
    else if (arg === '--sha') sha = argv[++i] ?? '';
    else if ((STEPS as readonly string[]).includes(arg)) step = arg as Step;
    else throw new Error(`usage: node scripts/auto-revert.ts [${STEPS.join('|')}] [--sha <sha>] [--dry-run]`);
  }
  if (!/^[0-9a-f]{40}$/.test(sha)) throw new Error('--sha (or SHA) must be a full commit sha');
  return { step, sha, dryRun };
}

/** Runs one step, reading the earlier steps' outputs from `env` (PR, AUTHOR, SUBJECT); `all` passes them along. */
export async function run(args: Args, ctx: Context, env: Record<string, string | undefined>): Promise<void> {
  const origin: Origin = { pr: env.PR ?? '', author: env.AUTHOR ?? '' };
  if (args.step === 'decide') await stepDecide(ctx);
  else if (args.step === 'revert') stepRevert(ctx);
  else if (args.step === 'open-pr') await stepOpenPr(ctx, { ...origin, subject: env.SUBJECT ?? '' });
  else if (args.step === 'tell-conflict') await stepTellConflict(ctx, origin);
  else {
    const decided = await stepDecide(ctx);
    if (!decided.revert) return;
    if (stepRevert(ctx)) await stepOpenPr(ctx, decided);
    else await stepTellConflict(ctx, decided);
  }
}

/** A `Request` that calls api.github.com with `token`. */
export function githubRequest(token: string, fetchFn: typeof fetch = fetch): Request {
  return (method, path, body) =>
    fetchFn(`https://api.github.com/${path}`, {
      method,
      headers: {
        Accept: 'application/vnd.github+json',
        Authorization: `Bearer ${token}`,
        'X-GitHub-Api-Version': '2022-11-28',
        'User-Agent': 'tallylift-auto-revert',
        'Content-Type': 'application/json',
      },
      ...(body === undefined ? {} : { body: JSON.stringify(body) }),
    }).then(res => ({
      ok: res.ok,
      status: res.status,
      json: () => (res.status === 204 ? Promise.resolve(null) : res.json()),
    }));
}

/** A `Request` through the `gh` CLI's login, for local runs without GH_TOKEN. */
export function ghCliRequest(): Request {
  return (method, path, body) => {
    try {
      const out = execFileSync('gh', ['api', '-X', method, path, ...(body === undefined ? [] : ['--input', '-'])], {
        input: body === undefined ? '' : JSON.stringify(body),
        encoding: 'utf8',
      });
      return Promise.resolve({ ok: true, status: 200, json: () => Promise.resolve(out ? JSON.parse(out) : null) });
    } catch {
      return Promise.resolve({ ok: false, status: 0, json: () => Promise.resolve(null) });
    }
  };
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const env = process.env;
  const append = (file: string | undefined, line: string) => {
    if (file) appendFileSync(file, `${line}\n`);
  };
  try {
    const args = parseArgs(process.argv.slice(2), env);
    const repo = env.GITHUB_REPOSITORY ?? '';
    if (!/^[\w.-]+\/[\w.-]+$/.test(repo)) throw new Error('GITHUB_REPOSITORY must be owner/name');
    const ctx: Context = {
      repo,
      sha: args.sha,
      runUrl: env.RUN_URL ?? '<run url>',
      dryRun: args.dryRun,
      git: gitArgs => execFileSync('git', gitArgs, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'inherit'] }),
      request: env.GH_TOKEN ? githubRequest(env.GH_TOKEN) : ghCliRequest(),
      output: (key, value) => {
        console.log(`${key}=${value}`);
        if (!args.dryRun) append(env.GITHUB_OUTPUT, `${key}=${value}`);
      },
      summary: line => {
        console.log(line);
        if (!args.dryRun) append(env.GITHUB_STEP_SUMMARY, line);
      },
      log: line => console.log(line),
    };
    await run(args, ctx, env);
  } catch (error) {
    console.error(`auto-revert: ${error instanceof Error ? error.message : String(error)}`);
    process.exitCode = 1;
  }
}
