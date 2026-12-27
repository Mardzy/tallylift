// A DataFs that works on a local copy (app storage, or localStorage in the browser) and syncs it with a GitHub
// repo. Reads and writes never wait for the network: a write lands locally and the file joins the queue. `push()`
// sends every queued file in ONE commit; `pull()` brings down files that changed on GitHub.
//
// Conflicts: each queued file remembers the GitHub version it was based on. If GitHub's copy moved on since then,
// the two edits are merged line by line (merge3). If both changed the same lines, the file is held as a conflict
// (not pushed, not overwritten) until the user picks "keep mine" or "keep GitHub's".
import type { DataFs } from './fs-store.ts';
import { gitBlobSha } from './git-sha.ts';
import { isOffline, type FileChange, type Head, type RepoApi } from './github-api.ts';
import { merge3 } from './merge3.ts';
import { combineNewDay, damage, isLogPath, lostSets, mergeProblem } from './sync-guards.ts';

export interface SyncState {
  /** The commit the local copy was last pulled from. */
  head: string | null;
  /** path → blob sha of the GitHub version the local file is based on. */
  manifest: Record<string, string>;
  /** Files changed locally and not pushed yet: path → base blob sha (null: the file didn't exist on GitHub). */
  pending: Record<string, string | null>;
  /** Files held back because GitHub and this device changed the same lines: path → GitHub's blob sha (null: deleted there). */
  conflicts: Record<string, string | null>;
  /** Why each held file needs the person, in words (a conflict, a damaged file, a merge that would count sets twice). */
  reasons: Record<string, string>;
  /** Files the person chose to push as they are after a hold: path → blob sha of that exact text. */
  allowed: Record<string, string>;
  lastSync: string | null;
  lastError: string | null;
}

export interface StateStore {
  load(): SyncState | null;
  save(state: SyncState): void;
}

export type SyncResult =
  { ok: true; pushed: number; pulled: number; conflicts: string[] } | { ok: false; offline: boolean; error: string };

export interface Sync {
  /** Push queued files (one commit), then pull. Never throws: the result says what happened. */
  sync(): Promise<SyncResult>;
  state(): SyncState;
  /** Called after any change: a local write, a pull that changed files, a status change. */
  subscribe(listener: () => void): () => void;
  /** Settle a conflict: keep this device's text (pushed next sync) or take GitHub's (this device's copy is kept in `copies()`). */
  resolve(path: string, keep: 'mine' | 'theirs'): Promise<void>;
  /** This device's versions set aside by "keep GitHub's" or a conflict on a file the sync didn't know, newest first. Local only. */
  copies(): Promise<SavedCopy[]>;
  /** Put a set-aside copy back in place of the current file (it then syncs like any edit) and drop the copy. */
  restoreCopy(file: string): Promise<void>;
  deleteCopy(file: string): Promise<void>;
}

export interface SavedCopy {
  /** Name inside COPIES. */
  file: string;
  /** The data file it is a version of. */
  path: string;
  /** When it was set aside (ISO). */
  at: string;
}

/** Local-only folder for set-aside copies; outside the data scope, so it never syncs and the app never reads it as data. */
export const COPIES = '.tallylift/conflicts';
const copyName = (path: string, at: string) => `${at.replace(/:/g, '-')}__${path.replace(/\//g, '~')}`;
const parseCopy = (file: string): SavedCopy | null => {
  const m = /^(\d{4}-\d{2}-\d{2}T\d{2})-(\d{2})-(\d{2}(?:\.\d+)?Z)__(.+)$/.exec(file);
  return m ? { file, at: `${m[1]}:${m[2]}:${m[3]}`, path: m[4]!.replace(/~/g, '/') } : null;
};

/** The files the coach plugin keeps; the rest of the repo (code, docs, the coach UI) is left alone. */
export const inDataScope = (path: string): boolean =>
  path === '.coach.json' ||
  path === 'exercises.md' ||
  path === 'exercises.app.json' ||
  path === 'gym.md' ||
  path.startsWith('athletes/');

const EMPTY: SyncState = {
  head: null,
  manifest: {},
  pending: {},
  conflicts: {},
  reasons: {},
  allowed: {},
  lastSync: null,
  lastError: null,
};

export interface SyncedFsOptions {
  inScope?: (path: string) => boolean;
  now?: () => Date;
  /** Shown in commit messages, e.g. "Android". */
  device?: string;
}

/** Commit message for a batch: the log days it touches, or a file count. */
export function commitMessage(paths: string[], device?: string): string {
  const days = [
    ...new Set(paths.map(p => /\/log\/(\d{4}-\d{2}-\d{2})\.md$/.exec(p)?.[1]).filter((d): d is string => !!d)),
  ].sort();
  const what =
    days.length && days.length === paths.length
      ? `Log ${days.join(', ')}`
      : days.length
        ? `Log ${days.join(', ')} and ${paths.length - days.length} more file${paths.length - days.length === 1 ? '' : 's'}`
        : `Update ${paths.length === 1 ? paths[0] : `${paths.length} files`}`;
  return `${what}${device ? ` (TallyLift, ${device})` : ' (TallyLift)'}`;
}

export function syncedFs(local: DataFs, api: RepoApi, store: StateStore, options: SyncedFsOptions = {}): DataFs & Sync {
  const inScope = options.inScope ?? inDataScope;
  const now = options.now ?? (() => new Date());
  let state: SyncState = { ...EMPTY, ...(store.load() ?? {}) };
  const listeners = new Set<() => void>();
  const save = (patch: Partial<SyncState>) => {
    state = { ...state, ...patch };
    store.save(state);
    listeners.forEach(l => l());
  };
  /** Changes to the queue and conflicts are applied to the CURRENT state, never to a snapshot from before a network call. */
  const editState = (f: (s: Pick<SyncState, 'pending' | 'conflicts' | 'manifest' | 'reasons' | 'allowed'>) => void) => {
    const next = {
      pending: { ...state.pending },
      conflicts: { ...state.conflicts },
      manifest: { ...state.manifest },
      reasons: { ...state.reasons },
      allowed: { ...state.allowed },
    };
    f(next);
    save(next);
  };

  // Every local change to a file bumps its generation, and the app's writes and the sync's own overwrites of one file
  // run one at a time. The sync notes a file's generation before a network call and only overwrites the file, or takes
  // it off the queue, if nothing was written to it meanwhile.
  const gens = new Map<string, number>();
  const gen = (path: string) => gens.get(path) ?? 0;
  const bump = (path: string) => gens.set(path, gen(path) + 1);
  const locks = new Map<string, Promise<unknown>>();
  const withPath = <T>(path: string, f: () => Promise<T>): Promise<T> => {
    const run = (locks.get(path) ?? Promise.resolve()).then(f, f);
    const tail = run.catch(() => undefined);
    locks.set(path, tail);
    void tail.then(() => locks.get(path) === tail && locks.delete(path));
    return run;
  };

  const markPending = (path: string) => {
    if (!inScope(path) || path in state.pending || path in state.conflicts) return void listeners.forEach(l => l());
    editState(s => void (s.pending[path] = s.manifest[path] ?? null));
  };
  const readLocal = async (path: string) => ((await local.exists(path)) ? local.readText(path) : null);
  const writeLocal = async (path: string, text: string) => {
    const dir = path.split('/').slice(0, -1).join('/');
    if (dir) await local.mkdirp(dir);
    await local.writeText(path, text);
  };
  const shaOf = async (text: string | null) => (text === null ? null : gitBlobSha(text));
  /** Keep this device's version of a file before it is replaced. */
  const setAside = async (path: string, text: string) => {
    await local.mkdirp(COPIES);
    await local.writeText(`${COPIES}/${copyName(path, now().toISOString())}`, text);
  };

  async function pull(head: Head): Promise<number> {
    if (head.commit === state.head) return 0;
    const remote = await api.tree(head.tree);
    let pulled = 0;
    const busy = (path: string) => path in state.pending || path in state.conflicts;
    for (const [path, sha] of remote) {
      if (!inScope(path) || busy(path) || state.manifest[path] === sha) continue;
      const g = gen(path);
      const mineSha = await shaOf(await readLocal(path));
      if (mineSha === sha) {
        editState(s => void (s.manifest[path] = sha));
        continue;
      }
      if (mineSha !== null && mineSha !== (state.manifest[path] ?? null)) {
        // The local file changed in a way the sync has no record of (say, after a reconnect): never overwrite it.
        if (!busy(path))
          editState(s => {
            s.conflicts[path] = sha;
            s.reasons[path] =
              "This device's copy changed in a way the sync has no record of, and GitHub's copy changed too.";
          });
        continue;
      }
      const text = await api.blob(sha);
      await withPath(path, async () => {
        if (gen(path) !== g || busy(path)) return; // written while downloading: the local edit wins, push merges later
        await writeLocal(path, text);
        editState(s => void (s.manifest[path] = sha));
        pulled++;
      });
    }
    for (const path of Object.keys(state.manifest)) {
      if (remote.has(path) || busy(path)) continue;
      await withPath(path, async () => {
        if (busy(path)) return;
        const mine = await readLocal(path);
        if (mine !== null && (await gitBlobSha(mine)) !== state.manifest[path]) {
          editState(s => {
            s.conflicts[path] = null;
            s.reasons[path] = 'Deleted on GitHub and changed here.';
          });
          return;
        }
        if (mine !== null) {
          await local.remove(path); // deleted on GitHub
          pulled++;
        }
        editState(s => void delete s.manifest[path]);
      });
    }
    save({ head: head.commit });
    return pulled;
  }

  /** One attempt: build a commit from the queue on top of `head`. Returns null when the branch moved meanwhile. */
  async function pushOnce(head: Head): Promise<{ pushed: number; conflicts: string[] } | null> {
    const remote = await api.tree(head.tree);
    const changes: FileChange[] = [];
    const settled: { path: string; sha: string | null; gen: number }[] = []; // GitHub's sha once this push lands
    const rebased: Record<string, string | null> = {}; // merged files: GitHub's sha is their new base
    const found: Record<string, string | null> = {};
    const why: Record<string, string> = {};
    for (const [path, base] of Object.entries(state.pending)) {
      const g = gen(path);
      const mine = await readLocal(path);
      const mineSha = await shaOf(mine);
      const theirSha = remote.get(path) ?? null;
      const hold = (text: string) => {
        found[path] = theirSha;
        why[path] = text;
      };
      /** Why `text` must not be pushed (damaged, or it drops sets from a finished day), unless the person allowed it. */
      const refuse = async (text: string | null, before: string | null) => {
        if (text === null || state.allowed[path] === (await gitBlobSha(text))) return null;
        return damage(path, text) ?? (before === null ? null : lostSets(path, before, text));
      };
      if (mineSha === theirSha) {
        settled.push({ path, sha: theirSha, gen: g }); // already the same on GitHub
        continue;
      }
      if (theirSha === base) {
        const unsafe = await refuse(mine, base !== null && isLogPath(path) ? await api.blob(base) : null);
        if (unsafe) {
          hold(unsafe);
          continue;
        }
        changes.push({ path, text: mine });
        settled.push({ path, sha: mineSha, gen: g });
        continue;
      }
      // GitHub's copy changed since this device read it.
      const theirs = theirSha === null ? null : await api.blob(theirSha);
      let merged: string | null = null;
      let reason = mine === null ? 'Deleted here and changed on GitHub.' : 'Changed here and deleted on GitHub.';
      let yielded = false; // this device's copy gave way to GitHub's whole file: keep it aside
      if (mine !== null && theirs !== null && base !== null) {
        merged = merge3(await api.blob(base), mine, theirs);
        reason = 'Changed on GitHub and here, on the same lines.';
        const clash = merged === null ? null : mergeProblem(path, mine, theirs, merged);
        if (clash) [merged, reason] = [null, clash];
      } else if (mine !== null && theirs !== null) {
        // Created on both sides: no common version, so combine a day by its structure.
        merged = combineNewDay(path, mine, theirs);
        reason = isLogPath(path)
          ? 'This day was started here and on GitHub, and both have sets logged.'
          : 'Created here and on GitHub.';
        yielded = merged === theirs;
        const clash = merged === null || yielded ? null : mergeProblem(path, mine, theirs, merged);
        if (clash) [merged, reason] = [null, clash];
      }
      const problem = merged === null ? null : await refuse(merged, theirs);
      if (merged === null || problem) {
        hold(problem ?? reason);
        continue;
      }
      const result = merged;
      const wrote = await withPath(path, async () => {
        if (gen(path) !== g) return false; // written while merging: try again next round
        if (yielded && mine !== null) await setAside(path, mine);
        await writeLocal(path, result);
        return true;
      });
      if (!wrote) continue;
      rebased[path] = theirSha;
      const mergedSha = await gitBlobSha(result);
      if (mergedSha !== theirSha) changes.push({ path, text: result });
      settled.push({ path, sha: mergedSha, gen: g });
    }
    const apply = (landed: boolean) =>
      editState(s => {
        for (const [path, sha] of Object.entries(rebased)) if (path in s.pending) s.pending[path] = sha;
        for (const [path, sha] of Object.entries(found)) {
          s.conflicts[path] = sha;
          s.reasons[path] = why[path] ?? 'Changed on GitHub and here.';
          delete s.pending[path];
        }
        if (!landed) return;
        for (const { path, sha, gen: g } of settled) {
          if (sha === null) delete s.manifest[path];
          else s.manifest[path] = sha;
          delete s.allowed[path];
          if (gen(path) === g) delete s.pending[path];
          else s.pending[path] = sha; // written again during the push: stays queued, on top of what just landed
        }
      });
    if (changes.length) {
      const commit = await api.commit(
        head,
        changes,
        commitMessage(
          changes.map(c => c.path),
          options.device,
        ),
      );
      if (!(await api.moveBranch(commit))) {
        apply(false);
        return null;
      }
    }
    apply(true);
    return { pushed: changes.length, conflicts: Object.keys(found) };
  }

  // One sync (or conflict action) at a time; a call during a sync waits for it and then runs, so nothing written meanwhile is missed.
  let queue: Promise<unknown> = Promise.resolve();
  const exclusive = <T>(f: () => Promise<T>): Promise<T> => {
    const run = queue.then(f, f);
    queue = run.catch(() => undefined);
    return run;
  };

  async function runSync(): Promise<SyncResult> {
    try {
      let pushed = 0;
      let conflicts: string[] = [];
      for (let attempt = 0; Object.keys(state.pending).length; attempt++) {
        if (attempt === 3) throw new Error('GitHub kept changing while syncing. Try again in a minute.');
        const r = await pushOnce(await api.head());
        if (r) {
          pushed += r.pushed;
          conflicts = r.conflicts;
          break;
        }
      }
      const pulled = await pull(await api.head());
      const held = Object.keys(state.conflicts).filter(p => !conflicts.includes(p));
      save({ lastSync: now().toISOString(), lastError: null });
      return { ok: true, pushed, pulled, conflicts: [...conflicts, ...held] };
    } catch (e) {
      const offline = isOffline(e);
      const error = offline
        ? 'Offline: changes are kept on this device and sync later.'
        : e instanceof Error
          ? e.message
          : String(e);
      save({ lastError: error });
      return { ok: false, offline, error };
    }
  }

  const fs: DataFs & Sync = {
    readText: p => local.readText(p),
    list: d => local.list(d),
    listDirs: d => local.listDirs(d),
    exists: p => local.exists(p),
    mkdirp: d => local.mkdirp(d),
    writeText: (path, text) =>
      withPath(path, async () => {
        bump(path);
        await local.writeText(path, text);
        bump(path);
        markPending(path);
      }),
    remove: path =>
      withPath(path, async () => {
        const had = await local.exists(path);
        bump(path);
        await local.remove(path);
        bump(path);
        if (had || path in state.manifest) markPending(path);
      }),

    sync: () => exclusive(runSync),
    state: () => state,
    subscribe(listener) {
      listeners.add(listener);
      return () => void listeners.delete(listener);
    },
    resolve: (path, keep) =>
      exclusive(async () => {
        if (!(path in state.conflicts)) return;
        const seenSha = state.conflicts[path] ?? null;
        const mineNow = await readLocal(path);
        const mineSha = await shaOf(mineNow);
        if (keep === 'mine') {
          editState(s => {
            delete s.conflicts[path];
            delete s.reasons[path];
            s.pending[path] = seenSha;
            if (mineSha) s.allowed[path] = mineSha; // the person chose this exact text: push it as it is
          });
          return;
        }
        // GitHub's copy as it is now, not as it was when the conflict was found: it may have been committed to since
        // (#914), and taking the old one would leave this device behind with no conflict to say so.
        const theirSha = (await api.tree((await api.head()).tree)).get(path) ?? null;
        const theirs = theirSha === null ? null : await api.blob(theirSha);
        await withPath(path, async () => {
          const mine = await readLocal(path);
          if (mine !== null && mine !== theirs) await setAside(path, mine);
          if (theirs === null) await local.remove(path);
          else await writeLocal(path, theirs);
          editState(s => {
            delete s.conflicts[path];
            delete s.reasons[path];
            if (theirSha === null) delete s.manifest[path];
            else s.manifest[path] = theirSha;
          });
        });
      }),
    async copies() {
      return (await local.list(COPIES))
        .map(parseCopy)
        .filter((c): c is SavedCopy => !!c)
        .sort((a, b) => b.at.localeCompare(a.at));
    },
    async restoreCopy(file) {
      const c = parseCopy(file);
      if (!c) return;
      await fs.writeText(c.path, await local.readText(`${COPIES}/${file}`));
      await local.remove(`${COPIES}/${file}`);
    },
    async deleteCopy(file) {
      await local.remove(`${COPIES}/${file}`);
      listeners.forEach(l => l());
    },
  };
  return fs;
}
