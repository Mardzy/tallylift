import { describe, expect, it } from 'vitest';
import {
  conflictComment,
  decide,
  originalPrComment,
  parseArgs,
  revertArgs,
  revertPrBody,
  revertPrTitle,
  run,
  type Context,
  type Facts,
  type Request,
} from '../scripts/auto-revert.ts';

const SHA = 'abcdef1234567890abcdef1234567890abcdef12';
const GREEN = '1234567890abcdef1234567890abcdef12345678';
const RUN = 'https://github.com/o/r/actions/runs/9';

const facts = (over: Partial<Facts> = {}): Facts => ({
  sha: SHA,
  onMain: true,
  subject: 'Add the thing (#42)',
  greenSha: '',
  greenContains: false,
  branchExists: false,
  ...over,
});

describe('decide', () => {
  it('reverts a failing commit on main', () => {
    expect(decide(facts())).toEqual({ revert: true, branch: 'revert/abcdef1', short: 'abcdef1' });
  });

  it('skips a commit that is no longer on main', () => {
    expect(decide(facts({ onMain: false }))).toEqual({ revert: false, reason: 'abcdef1 is no longer on main.' });
  });

  it('skips a revert', () => {
    expect(decide(facts({ subject: 'Revert "Add the thing (#42)"' }))).toEqual({
      revert: false,
      reason: 'abcdef1 is itself a revert; a human looks at it.',
    });
  });

  it('skips when a later commit containing this one already passed the whole of check', () => {
    expect(decide(facts({ greenSha: GREEN, greenContains: true }))).toEqual({
      revert: false,
      reason: 'a later commit (1234567) already passed the whole of check on main.',
    });
  });

  it('still reverts when the green commit is older or is this commit', () => {
    expect(decide(facts({ greenSha: GREEN, greenContains: false })).revert).toBe(true);
    expect(decide(facts({ greenSha: SHA, greenContains: true })).revert).toBe(true);
  });

  it('skips when the revert branch already exists', () => {
    expect(decide(facts({ branchExists: true }))).toEqual({
      revert: false,
      reason: 'branch revert/abcdef1 already exists.',
    });
  });

  it('checks in order: off main wins over everything else', () => {
    const all = facts({ onMain: false, subject: 'Revert x', greenSha: GREEN, greenContains: true, branchExists: true });
    expect(decide(all)).toEqual({ revert: false, reason: 'abcdef1 is no longer on main.' });
  });
});

describe('revertArgs', () => {
  it('reverts a normal commit as is', () => expect(revertArgs(1)).toEqual([]));
  it('reverts a merge commit against its first parent', () => expect(revertArgs(2)).toEqual(['-m', '1']));
});

describe('texts', () => {
  const text = { sha: SHA, subject: 'Add the thing (#42)', runUrl: RUN, pr: '42', author: 'dev' };

  it('names the PR and mentions its author', () => {
    expect(revertPrTitle(text.subject)).toBe('Revert "Add the thing (#42)"');
    expect(revertPrBody(text)).toBe(
      [
        `Reverts #42 (Add the thing (#42)) because \`check\` failed on \`main\` twice for ${SHA}, the second time on a re-run: ${RUN}`,
        '@dev main is red, so this puts it back to the last commit before yours. Fix forward on a new PR that re-applies the change.',
        'This PR goes through CI like any other; a human merges it.',
        'Opened by `.github/workflows/auto-revert.yml`.',
      ].join('\n\n'),
    );
  });

  it('names the commit and mentions nobody when no merged PR is found', () => {
    const body = revertPrBody({ ...text, pr: '', author: '' });
    expect(body).toContain('Reverts commit abcdef1 (Add the thing (#42))');
    expect(body).toContain('\n\nmain is red,');
    expect(body).not.toContain('@');
  });

  it('comments on the original PR', () => {
    expect(originalPrComment({ author: 'dev', runUrl: RUN, url: 'https://github.com/o/r/pull/50' })).toBe(
      `@dev \`check\` failed on \`main\` after this merged, and again on a re-run (${RUN}). Revert PR: https://github.com/o/r/pull/50`,
    );
  });

  it('tells the author a conflicting revert needs a fix by hand', () => {
    expect(conflictComment({ author: 'dev', runUrl: RUN })).toBe(
      `@dev \`check\` failed on \`main\` after this merged, and again on a re-run (${RUN}). An automatic revert conflicts with later commits, so main needs a fix by hand.`,
    );
  });
});

describe('parseArgs', () => {
  it('reads the step, sha and dry run', () => {
    expect(parseArgs(['revert', '--sha', SHA, '--dry-run'], {})).toEqual({ step: 'revert', sha: SHA, dryRun: true });
  });

  it('runs every step and takes SHA from the env by default', () => {
    expect(parseArgs([], { SHA })).toEqual({ step: 'all', sha: SHA, dryRun: false });
  });

  it('rejects a short sha or an unknown argument', () => {
    expect(() => parseArgs(['--sha', 'abcdef1'], {})).toThrow('full commit sha');
    expect(() => parseArgs(['--force'], { SHA })).toThrow('usage');
  });
});

/** A fake world: git answers by its first args, the API by method and path. Records every call and output. */
type WorldOptions = {
  git?: Record<string, string | Error>;
  api?: Record<string, unknown>;
  /** A failing HTTP status for a `METHOD path`, instead of an answer. */
  status?: Record<string, number>;
  dryRun?: boolean;
};

function world(opts: WorldOptions) {
  const gitCalls: string[] = [];
  const apiCalls: { method: string; path: string; body?: unknown }[] = [];
  const outputs: Record<string, string> = {};
  const summary: string[] = [];
  const log: string[] = [];
  const gitAnswers: Record<string, string | Error> = {
    [`merge-base --is-ancestor ${SHA} HEAD`]: '',
    [`log -1 --format=%s ${SHA}`]: 'Add the thing (#42)\n',
    [`ls-remote --exit-code --heads origin revert/abcdef1`]: new Error('exit 2'),
    [`rev-list --parents -n 1 ${SHA}`]: `${SHA} ${GREEN}\n`,
    ...opts.git,
  };
  const apiAnswers: Record<string, unknown> = {
    'GET repos/o/r/actions/workflows/check.yml/runs?branch=main&event=workflow_dispatch&status=success&per_page=1': {
      workflow_runs: [],
    },
    [`GET repos/o/r/commits/${SHA}/pulls`]: [
      { number: 41, merged_at: null, user: { login: 'other' } },
      { number: 42, merged_at: '2026-12-20T10:00:00Z', user: { login: 'dev' } },
    ],
    'POST repos/o/r/pulls': { number: 50, html_url: 'https://github.com/o/r/pull/50' },
    ...opts.api,
  };
  const request: Request = (method, path, body) => {
    apiCalls.push(body === undefined ? { method, path } : { method, path, body });
    const key = `${method} ${path}`;
    const failed = opts.status?.[key];
    if (failed) return Promise.resolve({ ok: false, status: failed, json: () => Promise.resolve({}) });
    const answer = key in apiAnswers ? apiAnswers[key] : method === 'POST' ? {} : undefined;
    const ok = answer !== undefined;
    return Promise.resolve({ ok, status: ok ? 200 : 404, json: () => Promise.resolve(answer) });
  };
  const ctx: Context = {
    repo: 'o/r',
    sha: SHA,
    runUrl: RUN,
    dryRun: opts.dryRun ?? false,
    git: args => {
      const key = args.join(' ');
      gitCalls.push(key);
      const answer = gitAnswers[key] ?? '';
      if (answer instanceof Error) throw answer;
      return answer;
    },
    request,
    output: (k, v) => {
      outputs[k] = v;
    },
    summary: line => summary.push(line),
    log: line => log.push(line),
  };
  return { ctx, gitCalls, apiCalls, outputs, summary, log };
}

describe('run', () => {
  it('decide: prints the outputs for a commit from a merged PR', async () => {
    const w = world({});
    await run({ step: 'decide', sha: SHA, dryRun: false }, w.ctx, {});
    expect(w.outputs).toEqual({
      branch: 'revert/abcdef1',
      short: 'abcdef1',
      pr: '42',
      author: 'dev',
      subject: 'Add the thing (#42)',
    });
    expect(w.summary).toEqual([]);
  });

  it('decide: skips with the reason in the summary when a later commit is green', async () => {
    const w = world({
      api: {
        'GET repos/o/r/actions/workflows/check.yml/runs?branch=main&event=workflow_dispatch&status=success&per_page=1':
          {
            workflow_runs: [{ head_sha: GREEN }],
          },
      },
    });
    await run({ step: 'decide', sha: SHA, dryRun: false }, w.ctx, {});
    expect(w.gitCalls).toContain(`merge-base --is-ancestor ${SHA} ${GREEN}`);
    expect(w.outputs).toEqual({ skip: 'true' });
    expect(w.summary).toEqual(['Not reverting: a later commit (1234567) already passed the whole of check on main.']);
  });

  it('decide: a later push that passed does not count, as it may not have run what failed', async () => {
    const w = world({
      api: {
        'GET repos/o/r/actions/workflows/check.yml/runs?branch=main&event=push&status=success&per_page=1': {
          workflow_runs: [{ head_sha: GREEN }],
        },
      },
    });
    await run({ step: 'decide', sha: SHA, dryRun: false }, w.ctx, {});
    expect(w.outputs).toMatchObject({ branch: 'revert/abcdef1' });
  });

  it('decide: a commit off main skips without reading its subject', async () => {
    const w = world({ git: { [`merge-base --is-ancestor ${SHA} HEAD`]: new Error('exit 1') } });
    await run({ step: 'decide', sha: SHA, dryRun: false }, w.ctx, {});
    expect(w.gitCalls).not.toContain(`log -1 --format=%s ${SHA}`);
    expect(w.summary).toEqual(['Not reverting: abcdef1 is no longer on main.']);
  });

  it('decide: no merged PR leaves pr and author empty', async () => {
    const w = world({ api: { [`GET repos/o/r/commits/${SHA}/pulls`]: [] } });
    await run({ step: 'decide', sha: SHA, dryRun: false }, w.ctx, {});
    expect(w.outputs).toMatchObject({ pr: '', author: '' });
  });

  it('decide: an API error fails the step', async () => {
    const w = world({ api: { [`GET repos/o/r/commits/${SHA}/pulls`]: undefined } });
    await expect(run({ step: 'decide', sha: SHA, dryRun: false }, w.ctx, {})).rejects.toThrow('GitHub API 404');
  });

  it('revert: a normal commit, then push', async () => {
    const w = world({});
    await run({ step: 'revert', sha: SHA, dryRun: false }, w.ctx, {});
    expect(w.gitCalls).toContain('switch -c revert/abcdef1');
    expect(w.gitCalls).toContain(`revert --no-edit ${SHA}`);
    expect(w.gitCalls.at(-1)).toBe('push origin HEAD:refs/heads/revert/abcdef1');
    expect(w.outputs).toEqual({});
  });

  it('revert: a merge commit uses -m 1', async () => {
    const w = world({ git: { [`rev-list --parents -n 1 ${SHA}`]: `${SHA} ${GREEN} ffff\n` } });
    await run({ step: 'revert', sha: SHA, dryRun: false }, w.ctx, {});
    expect(w.gitCalls).toContain(`revert --no-edit -m 1 ${SHA}`);
  });

  it('revert: a conflict aborts, pushes nothing and says so', async () => {
    const w = world({ git: { [`revert --no-edit ${SHA}`]: new Error('conflict') } });
    await run({ step: 'revert', sha: SHA, dryRun: false }, w.ctx, {});
    expect(w.gitCalls).toContain('revert --abort');
    expect(w.gitCalls.some(c => c.startsWith('push'))).toBe(false);
    expect(w.outputs).toEqual({ conflict: 'true' });
    expect(w.summary).toEqual(['The revert of abcdef1 conflicts with later commits; no PR opened.']);
  });

  it('open-pr: opens, labels, starts check and comments on the original PR', async () => {
    const w = world({});
    await run({ step: 'open-pr', sha: SHA, dryRun: false }, w.ctx, { PR: '42', AUTHOR: 'dev', SUBJECT: 'Add it' });
    expect(w.apiCalls.map(c => `${c.method} ${c.path}`)).toEqual([
      'POST repos/o/r/labels',
      'POST repos/o/r/pulls',
      'POST repos/o/r/issues/50/labels',
      'POST repos/o/r/actions/workflows/check.yml/dispatches',
      'POST repos/o/r/issues/42/comments',
    ]);
    expect(w.apiCalls[1]?.body).toMatchObject({ title: 'Revert "Add it"', head: 'revert/abcdef1', base: 'main' });
    expect(w.apiCalls[3]?.body).toEqual({ ref: 'revert/abcdef1' });
    expect(w.summary).toEqual(['Opened https://github.com/o/r/pull/50']);
  });

  it('open-pr: goes on when the label exists, and skips the comment with no PR', async () => {
    const w = world({ status: { 'POST repos/o/r/labels': 422 } });
    await run({ step: 'open-pr', sha: SHA, dryRun: false }, w.ctx, { SUBJECT: 'Add it' });
    expect(w.apiCalls.map(c => c.path)).not.toContain('repos/o/r/issues/42/comments');
    expect((w.apiCalls[1]?.body as { body: string }).body).toContain('Reverts commit abcdef1');
  });

  it.each([403, 500])('open-pr: stops before opening a PR when creating the label fails with %i', async status => {
    const w = world({ status: { 'POST repos/o/r/labels': status } });
    await expect(run({ step: 'open-pr', sha: SHA, dryRun: false }, w.ctx, { SUBJECT: 'Add it' })).rejects.toThrow(
      `GitHub API ${status} creating the revert label`,
    );
    expect(w.apiCalls.map(c => c.path)).toEqual(['repos/o/r/labels']);
  });

  it('tell-conflict: comments only when there is a PR', async () => {
    const w = world({});
    await run({ step: 'tell-conflict', sha: SHA, dryRun: false }, w.ctx, { PR: '42', AUTHOR: 'dev' });
    expect(w.apiCalls).toEqual([
      {
        method: 'POST',
        path: 'repos/o/r/issues/42/comments',
        body: { body: conflictComment({ author: 'dev', runUrl: RUN }) },
      },
    ]);
    const none = world({});
    await run({ step: 'tell-conflict', sha: SHA, dryRun: false }, none.ctx, {});
    expect(none.apiCalls).toEqual([]);
  });

  it('all: a conflict tells the author instead of opening a PR', async () => {
    const w = world({ git: { [`revert --no-edit ${SHA}`]: new Error('conflict') } });
    await run({ step: 'all', sha: SHA, dryRun: false }, w.ctx, {});
    expect(w.apiCalls.map(c => `${c.method} ${c.path}`)).toEqual([
      'GET repos/o/r/actions/workflows/check.yml/runs?branch=main&event=workflow_dispatch&status=success&per_page=1',
      `GET repos/o/r/commits/${SHA}/pulls`,
      'POST repos/o/r/issues/42/comments',
    ]);
  });

  it('dry run: reads but never writes', async () => {
    const w = world({ dryRun: true });
    await run({ step: 'all', sha: SHA, dryRun: true }, w.ctx, {});
    expect(w.apiCalls.every(c => c.method === 'GET')).toBe(true);
    expect(w.gitCalls.some(c => /^(switch|revert|push|config)/.test(c))).toBe(false);
    expect(w.log.join('\n')).toContain('would open PR revert/abcdef1 -> main');
    expect(w.log.join('\n')).toContain('would comment on #42');
  });
});
