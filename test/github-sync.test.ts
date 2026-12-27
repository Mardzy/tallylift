import { describe, expect, it, vi } from 'vitest';
import { createFsStore } from '../lib/store/fs-store.ts';
import { gitBlobSha } from '../lib/store/git-sha.ts';
import { githubApi, parseRepo, type FileChange, type Head, type RepoApi } from '../lib/store/github-api.ts';
import { memoryFs } from '../lib/store/memory-fs.ts';
import { commitMessage, syncedFs, type SyncState } from '../lib/store/synced-fs.ts';

/** GitHub in memory: commits, trees and blobs keyed by fake shas. */
class FakeGitHub implements RepoApi {
  blobs = new Map<string, string>();
  trees = new Map<string, Map<string, string>>();
  commits = new Map<string, { tree: string; message: string; parent: string | null }>();
  branch = '';
  offline = false;
  /** Before the next moveBranch, someone else pushes these changes. */
  raceWith: Record<string, string | null> | null = null;
  /** Run once inside the next commit / blob download (to write from "the app" while the network call is in flight). */
  onCommit: (() => Promise<void>) | null = null;
  onBlob: (() => Promise<void>) | null = null;
  private n = 0;

  constructor(files: Record<string, string>) {
    this.branch = this.make(null, files, 'initial');
  }
  private check() {
    if (this.offline) throw new TypeError('fetch failed');
  }
  private make(parent: string | null, changes: Record<string, string | null>, message: string): string {
    const tree = new Map(parent ? this.trees.get(this.commits.get(parent)!.tree) : []);
    for (const [path, text] of Object.entries(changes)) {
      if (text === null) tree.delete(path);
      else {
        const blobSha = `blob:${text}`; // stand-in sha; real git shas are checked against gitBlobSha below
        this.blobs.set(blobSha, text);
        tree.set(path, blobSha);
      }
    }
    const treeSha = `tree${++this.n}`;
    this.trees.set(treeSha, tree);
    const sha = `commit${this.n}`;
    this.commits.set(sha, { tree: treeSha, message, parent });
    return sha;
  }
  /** Someone else (the laptop, a coach chat) pushes. */
  external(changes: Record<string, string | null>) {
    this.branch = this.make(this.branch, changes, 'external');
  }
  file(path: string) {
    const sha = this.trees.get(this.commits.get(this.branch)!.tree)!.get(path);
    return sha ? this.blobs.get(sha) : undefined;
  }
  /** Commits made by the app (not the initial or external ones). */
  appCommits() {
    return [...this.commits.values()].filter(c => c.message !== 'initial' && c.message !== 'external');
  }

  async head(): Promise<Head> {
    this.check();
    return { commit: this.branch, tree: this.commits.get(this.branch)!.tree };
  }
  async tree(sha: string) {
    this.check();
    return new Map(this.trees.get(sha));
  }
  async blob(sha: string) {
    this.check();
    const hook = this.onBlob;
    this.onBlob = null;
    if (hook) await hook();
    const b = this.blobs.get(sha);
    if (b === undefined) throw new Error(`no blob ${sha}`);
    return b;
  }
  async commit(parent: Head, changes: FileChange[], message: string) {
    this.check();
    const hook = this.onCommit;
    this.onCommit = null;
    if (hook) await hook();
    return this.make(parent.commit, Object.fromEntries(changes.map(c => [c.path, c.text])), message);
  }
  async moveBranch(commit: string) {
    this.check();
    if (this.raceWith) {
      this.external(this.raceWith);
      this.raceWith = null;
    }
    if (this.commits.get(commit)!.parent !== this.branch) return false;
    this.branch = commit;
    return true;
  }
}

// The fake uses "blob:<text>" as the sha; make the sync agree by hashing the same way.
vi.mock('../lib/store/git-sha.ts', async orig => ({
  ...(await orig<typeof import('../lib/store/git-sha.ts')>()),
  gitBlobSha: async (t: string) => `blob:${t}`,
}));

const COACH = '{"default_athlete":"me"}\n';
const DAY = 'athletes/me/log/2026-12-14.md';
const LOG =
  '---\ndate: 2026-12-14\nsession: Push\nstatus: planned\n---\n\n## Plan\n- Bench: 80 x 5, 80 x 5\n- Row: 60 x 8, 60 x 8\n\n## Actual\n';

function setup(
  files: Record<string, string> = { '.coach.json': COACH, [DAY]: LOG, 'README.md': 'code, not data\n' },
  gh = new FakeGitHub(files),
  local = memoryFs(),
) {
  let saved: SyncState | null = null;
  const fs = syncedFs(
    local,
    gh,
    { load: () => saved, save: s => void (saved = structuredClone(s)) },
    { now: () => new Date('2026-12-14T12:00:00Z') },
  );
  const store = createFsStore(fs, {});
  return { gh, local, fs, store, saved: () => saved };
}

describe('GitHub sync', () => {
  it('first sync pulls only the coach data files', async () => {
    const { gh, local, fs } = setup();
    const r = await fs.sync();
    expect(r).toMatchObject({ ok: true, pushed: 0, pulled: 2 });
    expect(local.files).toEqual({ '.coach.json': COACH, [DAY]: LOG });
    expect(gh.appCommits()).toHaveLength(0);
    expect(fs.state().lastSync).toBe('2026-12-14T12:00:00.000Z');
  });

  it('queues local writes and pushes them as one commit', async () => {
    const { gh, fs, store } = setup();
    await fs.sync();
    await store.appendSet('me', '2026-12-14', 'Bench', '80', '5');
    await store.appendSet('me', '2026-12-14', 'Bench', '80', '5');
    expect(Object.keys(fs.state().pending)).toEqual([DAY]);
    expect(gh.file(DAY)).toBe(LOG); // nothing pushed yet
    const r = await fs.sync();
    expect(r).toMatchObject({ ok: true, pushed: 1 });
    expect(gh.appCommits()).toHaveLength(1);
    expect(gh.appCommits()[0]!.message).toBe('Log 2026-12-14 (TallyLift)');
    expect(gh.file(DAY)).toContain('- Bench: 80x5, 80x5');
    expect(fs.state().pending).toEqual({});
  });

  it('ten sets logged offline become one commit when back online', async () => {
    const { gh, fs, store } = setup();
    await fs.sync();
    gh.offline = true;
    for (let i = 0; i < 5; i++) {
      await store.appendSet('me', '2026-12-14', 'Bench', '80', '5');
      await store.appendSet('me', '2026-12-14', 'Row', '60', '8');
    }
    const off = await fs.sync();
    expect(off).toMatchObject({ ok: false, offline: true });
    expect(fs.state().lastError).toMatch(/Offline/);
    expect(Object.keys(fs.state().pending)).toEqual([DAY]);
    gh.offline = false;
    expect(await fs.sync()).toMatchObject({ ok: true, pushed: 1 });
    expect(gh.appCommits()).toHaveLength(1);
    expect(gh.file(DAY)).toContain('- Row: 60x8, 60x8, 60x8, 60x8, 60x8');
  });

  it('pulls a session planned elsewhere and a deleted file', async () => {
    const { gh, local, fs } = setup();
    await fs.sync();
    const next = 'athletes/me/log/2026-12-16.md';
    gh.external({ [next]: '# 2026-12-16 — Pull\n', [DAY]: null });
    expect(await fs.sync()).toMatchObject({ ok: true, pulled: 2 });
    expect(local.files[next]).toBe('# 2026-12-16 — Pull\n');
    expect(DAY in local.files).toBe(false);
  });

  it('merges a stale file when GitHub changed other lines', async () => {
    const { gh, fs, store } = setup();
    await fs.sync();
    await store.appendSet('me', '2026-12-14', 'Bench', '80', '5');
    gh.external({ [DAY]: LOG.replace('- Row: 60 x 8, 60 x 8', '- Row: 62.5 x 8, 62.5 x 8') }); // the coach changed the plan
    expect(await fs.sync()).toMatchObject({ ok: true, pushed: 1, conflicts: [] });
    const text = gh.file(DAY)!;
    expect(text).toContain('- Row: 62.5 x 8, 62.5 x 8');
    expect(text).toContain('## Actual\n- Bench: 80x5');
    expect(await fs.readText(DAY)).toBe(text);
    expect(fs.state().pending).toEqual({});
  });

  it("holds a real conflict and resolves it either way; keeping GitHub's sets this device's copy aside", async () => {
    const { gh, fs, store } = setup();
    await fs.sync();
    await store.appendSet('me', '2026-12-14', 'Bench', '80', '5');
    await fs.sync();
    const synced = gh.file(DAY)!;
    for (const keep of ['mine', 'theirs'] as const) {
      await store.appendSet('me', '2026-12-14', 'Bench', '80', '5'); // "- Bench: 80x5, 80x5"
      const mine = await fs.readText(DAY);
      const theirs = synced.replace('## Actual\n- Bench: 80x5', '## Actual\n- Bench: 80x3'); // the same line, changed elsewhere
      gh.external({ [DAY]: theirs });
      const r = await fs.sync();
      expect(r).toMatchObject({ ok: true, pushed: 0, conflicts: [DAY] });
      expect(gh.file(DAY)).toBe(theirs); // GitHub's copy untouched
      expect(await fs.readText(DAY)).toBe(mine); // and so is mine
      await fs.resolve(DAY, keep);
      expect(fs.state().conflicts).toEqual({});
      await fs.sync();
      expect(gh.file(DAY)).toBe(keep === 'mine' ? mine : theirs);
      expect(await fs.readText(DAY)).toBe(keep === 'mine' ? mine : theirs);
      if (keep === 'theirs') {
        const [copy, ...rest] = await fs.copies();
        expect(rest).toHaveLength(0);
        expect(copy).toMatchObject({ path: DAY, at: '2026-12-14T12:00:00.000Z' });
        await fs.restoreCopy(copy!.file); // one wrong tap is undone
        expect(await fs.copies()).toEqual([]);
        await fs.sync();
        expect(gh.file(DAY)).toBe(mine);
      }
      gh.external({ [DAY]: synced }); // reset for the next round
      await fs.sync();
    }
  });

  it('a file written during a push stays queued and is not overwritten later (R1)', async () => {
    const { gh, fs, store } = setup({
      '.coach.json': COACH,
      [DAY]: LOG,
      'athletes/me/profile.md': '# Profile\n\nHeight: 180\n',
    });
    await fs.sync();
    await store.appendSet('me', '2026-12-14', 'Bench', '80', '5');
    gh.onCommit = () => fs.writeText('athletes/me/profile.md', '# Profile\n\nHeight: 181\n'); // edited while the push runs
    await fs.sync();
    expect(Object.keys(fs.state().pending)).toEqual(['athletes/me/profile.md']);
    gh.external({ 'athletes/me/profile.md': '# Profile A\n\nHeight: 180\n' }); // the laptop changes another line
    await fs.sync();
    expect(gh.file('athletes/me/profile.md')).toBe('# Profile A\n\nHeight: 181\n');
    expect(await fs.readText('athletes/me/profile.md')).toBe('# Profile A\n\nHeight: 181\n');
  });

  it('a set logged while a pull downloads that day is kept (R2)', async () => {
    const { gh, fs, store } = setup();
    await fs.sync();
    gh.external({ [DAY]: LOG.replace('- Row: 60 x 8, 60 x 8', '- Row: 62.5 x 8, 62.5 x 8') });
    gh.onBlob = async () => void (await store.appendSet('me', '2026-12-14', 'Bench', '80', '5'));
    await fs.sync();
    expect(await fs.readText(DAY)).toContain('- Bench: 80x5');
    await fs.sync();
    const text = gh.file(DAY)!;
    expect(text).toContain('- Bench: 80x5');
    expect(text).toContain('- Row: 62.5 x 8, 62.5 x 8');
    expect(await fs.readText(DAY)).toBe(text);
  });

  it('a reconnect without the old queue never overwrites unsynced local edits (R3)', async () => {
    const first = setup();
    await first.fs.sync();
    first.gh.offline = true;
    await first.store.appendSet('me', '2026-12-14', 'Bench', '80', '5');
    const mine = await first.fs.readText(DAY);
    first.gh.offline = false;
    first.gh.external({ [DAY]: LOG + '- Curl: 12x10\n' });
    const again = setup(undefined, first.gh, first.local); // same local copy, fresh sync state
    const r = await again.fs.sync();
    expect(r).toMatchObject({ ok: true, conflicts: [DAY] });
    expect(await again.fs.readText(DAY)).toBe(mine);
    await again.fs.resolve(DAY, 'theirs');
    expect((await again.fs.copies())[0]).toMatchObject({ path: DAY });
  });

  it("Keep GitHub's takes its copy as it is now, not as it was when the conflict was found (#914)", async () => {
    const { gh, fs, store } = setup();
    await fs.sync();
    await store.appendSet('me', '2026-12-14', 'Bench', '80', '5');
    gh.external({ [DAY]: LOG + '- Bench: 90x5\n' });
    expect(await fs.sync()).toMatchObject({ ok: true, conflicts: [DAY] });
    const newer = LOG + '- Bench: 100x5\n';
    gh.external({ [DAY]: newer });
    await fs.sync();
    await fs.resolve(DAY, 'theirs');
    expect(await fs.readText(DAY)).toBe(newer);
    expect(await fs.sync()).toMatchObject({ ok: true, pushed: 0, pulled: 0, conflicts: [] });
  });

  it('a file deleted on GitHub but changed here is a conflict, not a delete', async () => {
    const { gh, fs, local } = setup({ '.coach.json': COACH, [DAY]: LOG, 'athletes/me/program.md': '# P\n' });
    await fs.sync();
    await local.writeText('athletes/me/program.md', '# P changed outside the app\n');
    gh.external({ 'athletes/me/program.md': null });
    expect(await fs.sync()).toMatchObject({ ok: true, conflicts: ['athletes/me/program.md'] });
    expect(await fs.readText('athletes/me/program.md')).toBe('# P changed outside the app\n');
  });

  it('retries when someone pushes between the commit and the branch update', async () => {
    const { gh, fs, store } = setup();
    await fs.sync();
    await store.appendSet('me', '2026-12-14', 'Bench', '80', '5');
    gh.raceWith = { 'athletes/me/program.md': '# Program\n' };
    expect(await fs.sync()).toMatchObject({ ok: true, pushed: 1 });
    expect(gh.file('athletes/me/program.md')).toBe('# Program\n');
    expect(gh.file(DAY)).toContain('- Bench: 80x5');
    expect(await fs.readText('athletes/me/program.md')).toBe('# Program\n');
  });

  it('keeps the queue across restarts', async () => {
    const { gh, fs, store, local, saved } = setup();
    await fs.sync();
    gh.offline = true;
    await store.appendSet('me', '2026-12-14', 'Bench', '80', '5');
    const again = syncedFs(local, gh, { load: saved, save: () => undefined });
    gh.offline = false;
    expect(await again.sync()).toMatchObject({ ok: true, pushed: 1 });
  });

  describe('a day started here and on GitHub (no common version)', () => {
    /** The phone writes DAY before it has ever pulled it; GitHub has `theirs`. */
    const both = async (mine: string, theirs: string) => {
      const t = setup({ '.coach.json': COACH, [DAY]: theirs });
      t.gh.offline = true;
      await t.fs.sync();
      await t.fs.writeText(DAY, mine);
      t.gh.offline = false;
      return { ...t, result: await t.fs.sync() };
    };
    const PHONE = '---\ndate: 2026-12-14\nsession: Session\nstatus: done\n---\n\n## Actual\n- Bench: 80x5, 80x5\n';

    it('sets logged here go onto the plan written on GitHub', async () => {
      const { gh, fs, result } = await both(PHONE, LOG);
      expect(result).toMatchObject({ ok: true, pushed: 1, conflicts: [] });
      const text = gh.file(DAY)!;
      expect(text).toBe(LOG.replace('status: planned', 'status: done') + '- Bench: 80x5, 80x5\n');
      expect(await fs.readText(DAY)).toBe(text);
    });

    it("a plan made here with no sets gives way to GitHub's day, and is set aside", async () => {
      const appPlan = LOG.replace('session: Push', 'session: Pull');
      const { gh, fs, result } = await both(appPlan, LOG);
      expect(result).toMatchObject({ ok: true, pushed: 0, conflicts: [] });
      expect(gh.file(DAY)).toBe(LOG);
      expect(await fs.readText(DAY)).toBe(LOG);
      expect((await fs.copies()).map(c => c.path)).toEqual([DAY]);
    });

    it('both with sets logged: the person picks', async () => {
      const coach = LOG.replace('status: planned', 'status: done') + '- Row: 60x8\n';
      const { gh, fs, result } = await both(PHONE, coach);
      expect(result).toMatchObject({ ok: true, pushed: 0, conflicts: [DAY] });
      expect(fs.state().reasons[DAY]).toMatch(/both have sets logged/);
      expect(gh.file(DAY)).toBe(coach);
      expect(await fs.readText(DAY)).toBe(PHONE);
    });
  });

  it('a merge that would log an exercise on two lines is held, not pushed', async () => {
    const { gh, fs } = setup();
    await fs.sync();
    await fs.writeText(DAY, LOG + '- Leg Press: 200x10\n'); // the phone starts the line
    gh.external({ [DAY]: LOG + '- Leg Press: 200x10, 200x10\n' }); // the coach writes the whole line
    expect(await fs.sync()).toMatchObject({ ok: true, pushed: 0, conflicts: [DAY] });
    expect(fs.state().reasons[DAY]).toMatch(/Leg Press on two lines/);
    expect(gh.file(DAY)).toBe(LOG + '- Leg Press: 200x10, 200x10\n');
  });

  it('a damaged file is not pushed until the person says so', async () => {
    const { gh, fs } = setup();
    await fs.sync();
    const cut = LOG.replace('status: planned', 'status: done') + '- Bench: 80x5, 8'; // cut short mid-set
    await fs.writeText(DAY, cut);
    expect(await fs.sync()).toMatchObject({ ok: true, pushed: 0, conflicts: [DAY] });
    expect(fs.state().reasons[DAY]).toMatch(/can't be read \("8"\)/);
    expect(gh.file(DAY)).toBe(LOG);
    await fs.resolve(DAY, 'mine'); // the person looked and wants it as it is
    expect(await fs.sync()).toMatchObject({ ok: true, pushed: 1 });
    expect(gh.file(DAY)).toBe(cut);
  });

  it('an empty file is never pushed silently', async () => {
    const { gh, fs } = setup();
    await fs.sync();
    await fs.writeText(DAY, '');
    expect(await fs.sync()).toMatchObject({ conflicts: [DAY] });
    expect(fs.state().reasons[DAY]).toMatch(/empty/);
    expect(gh.file(DAY)).toBe(LOG);
  });

  it('removing logged sets from a finished day waits for the person', async () => {
    const { gh, fs, store } = setup();
    await fs.sync();
    await store.appendSet('me', '2026-12-14', 'Bench', '80', '5');
    await store.appendSet('me', '2026-12-14', 'Bench', '80', '5');
    await fs.sync();
    await store.updateSet('me', '2026-12-14', 'Bench', 1, null);
    expect(await fs.sync()).toMatchObject({ ok: true, pushed: 0, conflicts: [DAY] });
    expect(fs.state().reasons[DAY]).toMatch(/removes 1 logged set from a finished day/);
    expect(gh.file(DAY)).toContain('- Bench: 80x5, 80x5');
    await fs.resolve(DAY, 'theirs'); // put the set back
    expect(await fs.readText(DAY)).toContain('- Bench: 80x5, 80x5');
  });

  it('a delete is pushed as a delete', async () => {
    const { gh, fs } = setup();
    await fs.sync();
    await fs.remove(DAY);
    await fs.sync();
    expect(gh.file(DAY)).toBeUndefined();
  });
});

describe('commit messages', () => {
  it('names the log days, or counts files', () => {
    expect(commitMessage(['athletes/p/log/2026-12-14.md'], 'Android')).toBe('Log 2026-12-14 (TallyLift, Android)');
    expect(commitMessage(['athletes/p/log/2026-12-14.md', 'athletes/p/program.md'])).toBe(
      'Log 2026-12-14 and 1 more file (TallyLift)',
    );
    expect(commitMessage(['athletes/p/program.md'])).toBe('Update athletes/p/program.md (TallyLift)');
  });
});

describe('GitHub REST client', () => {
  it('parses repo names and URLs', () => {
    expect(parseRepo('mardzy/training')).toEqual({ owner: 'mardzy', repo: 'training' });
    expect(parseRepo('https://github.com/Mardzy/training.git')).toEqual({ owner: 'Mardzy', repo: 'training' });
    expect(parseRepo('training')).toBeNull();
  });

  it('writes a batch as tree, commit and a non-forced branch update', async () => {
    const calls: { method: string; url: string; body: unknown }[] = [];
    const fake = (async (url: string, init: RequestInit) => {
      calls.push({ method: init.method!, url, body: init.body ? JSON.parse(init.body as string) : undefined });
      const json = url.endsWith('/git/trees') ? { sha: 't2' } : url.endsWith('/git/commits') ? { sha: 'c2' } : {};
      return new Response(JSON.stringify(json), { status: 200 });
    }) as typeof fetch;
    const api = githubApi({ owner: 'o', repo: 'r', branch: 'main' }, 'tok', fake);
    const sha = await api.commit(
      { commit: 'c1', tree: 't1' },
      [
        { path: 'a.md', text: 'x\n' },
        { path: 'b.md', text: null },
      ],
      'msg',
    );
    expect(sha).toBe('c2');
    expect(await api.moveBranch('c2')).toBe(true);
    expect(calls.map(c => `${c.method} ${c.url.replace('https://api.github.com/repos/o/r', '')}`)).toEqual([
      'POST /git/trees',
      'POST /git/commits',
      'PATCH /git/refs/heads/main',
    ]);
    expect(calls[0]!.body).toEqual({
      base_tree: 't1',
      tree: [
        { path: 'a.md', mode: '100644', type: 'blob', content: 'x\n' },
        { path: 'b.md', mode: '100644', type: 'blob', sha: null },
      ],
    });
    expect(calls[1]!.body).toEqual({ message: 'msg', tree: 't2', parents: ['c1'] });
    expect(calls[2]!.body).toEqual({ sha: 'c2', force: false });
  });

  const R = { owner: 'o', repo: 'r', branch: 'main' };
  const status = (s: number, message = 'nope') =>
    (async () => new Response(JSON.stringify({ message }), { status: s })) as unknown as typeof fetch;

  it("treats only a non-fast-forward 422 as 'the branch moved'", async () => {
    expect(await githubApi(R, 't', status(422, 'Update is not a fast forward')).moveBranch('c')).toBe(false);
    await expect(githubApi(R, 't', status(422, 'Object does not exist')).moveBranch('c')).rejects.toThrow(
      /Object does not exist/,
    );
  });

  it('explains a bad token, refuses classic tokens, and proves the token can write', async () => {
    await expect(githubApi(R, 'github_pat_x', status(401)).checkAccess()).rejects.toThrow(/didn't accept that token/);
    await expect(githubApi(R, 'ghp_abc', status(200)).checkAccess()).rejects.toThrow(/classic token/);
    const calls: string[] = [];
    const readOnly = (async (url: string, init: RequestInit) => {
      calls.push(`${init.method} ${url.replace('https://api.github.com/repos/o/r', '')}`);
      if (init.method === 'POST')
        return new Response('{"message":"Resource not accessible by personal access token"}', { status: 403 });
      return new Response(JSON.stringify({ permissions: { push: true } }), { status: 200 }); // the account can push; the token can't
    }) as typeof fetch;
    await expect(githubApi(R, 'github_pat_x', readOnly).checkAccess()).rejects.toThrow(
      /can read the repository but not write/,
    );
    expect(calls).toEqual(['GET ', 'GET /branches/main', 'POST /git/blobs']);
  });

  it('reads the private flag: only an explicit false is public', async () => {
    const repo = (body: object) =>
      (async () =>
        new Response(JSON.stringify({ permissions: { push: true }, ...body }), {
          status: 200,
        })) as unknown as typeof fetch;
    expect(await githubApi(R, 'github_pat_x', repo({ private: false })).checkAccess()).toEqual({ isPublic: true });
    expect(await githubApi(R, 'github_pat_x', repo({ private: true })).checkAccess()).toEqual({ isPublic: false });
    expect(await githubApi(R, 'github_pat_x', repo({})).checkAccess()).toEqual({ isPublic: false });
    expect(await githubApi(R, 't', repo({ private: false })).isPublic()).toBe(true);
    expect(await githubApi(R, 't', repo({ private: true })).isPublic()).toBe(false);
  });
});

describe('git blob sha', () => {
  it('matches git hash-object', async () => {
    const { gitBlobSha: real } =
      await vi.importActual<typeof import('../lib/store/git-sha.ts')>('../lib/store/git-sha.ts');
    expect(await real('hello\n')).toBe('ce013625030ba8dba906f756967f9e9ca394464a');
    expect(gitBlobSha).toBeDefined();
  });
});
