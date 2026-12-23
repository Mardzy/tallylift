import { createHash } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import type { FileChange, Head, RepoApi } from '../lib/store/github-api.ts';
import { memoryFs } from '../lib/store/memory-fs.ts';
import { syncedFs, type SyncState } from '../lib/store/synced-fs.ts';
import { makeBigSample } from '../scripts/make-big-sample.ts';

// Performance check (#312), sync side: the tree compare on a repo of 700+ files, against an in-memory GitHub. Run alone
// with `pnpm test test/sync-perf`. A pull checks every file of the tree against the device's copy, so this is the cost of
// the second and every later sync. Budgets are Node on a CI runner, not a phone: see docs/development.md#performance-check.

/** Most a sync may take on 1,000 files when one of them changed (the tree compare, plus the one download). */
const PULL_BUDGET_MS = 1500;
/** Most a first sync may take: 1,000 files downloaded and written. */
const FIRST_PULL_BUDGET_MS = 4000;
/** Most a sync may take with 20 edited days to push, on 1,000 files. */
const PUSH_BUDGET_MS = 2500;

/** GitHub in memory, with real blob shas (so the compare does the same hashing as against GitHub). */
class FakeRemote implements RepoApi {
  blobs = new Map<string, string>();
  trees = new Map<string, Map<string, string>>();
  parents = new Map<string, string | null>();
  branch = '';
  private n = 0;
  constructor(initial: Record<string, string>) {
    this.branch = this.make(null, initial);
  }
  private make(parent: string | null, changes: Record<string, string | null>): string {
    const tree = new Map(parent ? this.trees.get(this.treeOf(parent)) : []);
    for (const [path, text] of Object.entries(changes)) {
      if (text === null) tree.delete(path);
      else tree.set(path, this.put(text));
    }
    const id = `${++this.n}`;
    this.trees.set(`tree${id}`, tree);
    this.parents.set(`commit${id}`, parent);
    return `commit${id}`;
  }
  private put(text: string): string {
    const sha = createHash('sha1')
      .update(`blob ${Buffer.byteLength(text)}\0`)
      .update(text)
      .digest('hex');
    this.blobs.set(sha, text);
    return sha;
  }
  private treeOf = (commit: string) => `tree${commit.slice('commit'.length)}`;
  external(changes: Record<string, string | null>) {
    this.branch = this.make(this.branch, changes);
  }
  async head(): Promise<Head> {
    return { commit: this.branch, tree: this.treeOf(this.branch) };
  }
  async tree(sha: string) {
    return new Map(this.trees.get(sha));
  }
  async blob(sha: string) {
    return this.blobs.get(sha)!;
  }
  async commit(parent: Head, changes: FileChange[]) {
    return this.make(parent.commit, Object.fromEntries(changes.map(c => [c.path, c.text])));
  }
  async moveBranch(commit: string) {
    if (this.parents.get(commit) !== this.branch) return false;
    this.branch = commit;
    return true;
  }
}

/** 1,000+ files: two athletes, two years each. */
const files = makeBigSample({ athletes: ['sam', 'alex'] });
const DAY = 'athletes/sam/log/2026-12-22.md';

function setup() {
  const remote = new FakeRemote({ ...files, 'README.md': 'code, not data\n' });
  let saved: SyncState | null = null;
  const local = memoryFs();
  const fs = syncedFs(local, remote, { load: () => saved, save: s => void (saved = structuredClone(s)) });
  return { remote, local, fs };
}
const timed = async (f: () => Promise<unknown>) => {
  const start = performance.now();
  await f();
  return Math.round(performance.now() - start);
};

describe('sync on a big repo', () => {
  it('has the size the budgets are written for', () => {
    expect(Object.keys(files).length).toBeGreaterThanOrEqual(700);
  });

  it('first sync downloads every file inside its budget', async () => {
    const { fs, local } = setup();
    const ms = await timed(() => fs.sync());
    expect(Object.keys(local.files)).toHaveLength(Object.keys(files).length);
    expect(ms).toBeLessThan(FIRST_PULL_BUDGET_MS);
  });

  it('a sync after one change on GitHub compares the whole tree inside its budget', async () => {
    const { fs, remote, local } = setup();
    await fs.sync();
    remote.external({ [DAY]: `${files[DAY]}\n- Extra: 10x10\n` });
    let result;
    const ms = await timed(async () => void (result = await fs.sync()));
    expect(result).toMatchObject({ ok: true, pushed: 0, pulled: 1 });
    expect(local.files[DAY]).toContain('Extra');
    expect(ms).toBeLessThan(PULL_BUDGET_MS);
  });

  it('a sync that pushes 20 edited days on top of 1,000 files stays inside its budget', async () => {
    const { fs, local } = setup();
    await fs.sync();
    const days = Object.keys(files)
      .filter(p => p.startsWith('athletes/sam/log/'))
      .slice(0, 20);
    for (const day of days) await fs.writeText(day, `${files[day]}\n## Notes\nEdited here.\n`);
    let result;
    const ms = await timed(async () => void (result = await fs.sync()));
    expect(result).toMatchObject({ ok: true, pushed: 20 });
    expect(local.files[days[0]!]).toContain('Edited here.');
    expect(ms).toBeLessThan(PUSH_BUDGET_MS);
  });
});
