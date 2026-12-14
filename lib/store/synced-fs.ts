// A DataFs that works on a local copy (app storage, or localStorage in the browser) and syncs it with a GitHub
// repo. Reads and writes never wait for the network: a write lands locally and the file joins the queue. `push()`
// sends every queued file in ONE commit; `pull()` brings down files that changed on GitHub.
//
// Conflicts: each queued file remembers the GitHub version it was based on. If GitHub's copy moved on since then,
// the two edits are merged line by line (merge3). If both changed the same lines, the file is held as a conflict
// (not pushed, not overwritten) until the user picks "keep mine" or "keep GitHub's".
import type { DataFs } from "./fs-store.ts";
import { gitBlobSha } from "./git-sha.ts";
import { isOffline, type FileChange, type Head, type RepoApi } from "./github-api.ts";
import { merge3 } from "./merge3.ts";

export interface SyncState {
  /** The commit the local copy was last pulled from. */
  head: string | null;
  /** path → blob sha of the GitHub version the local file is based on. */
  manifest: Record<string, string>;
  /** Files changed locally and not pushed yet: path → base blob sha (null: the file didn't exist on GitHub). */
  pending: Record<string, string | null>;
  /** Files held back because GitHub and this device changed the same lines: path → GitHub's blob sha (null: deleted there). */
  conflicts: Record<string, string | null>;
  lastSync: string | null;
  lastError: string | null;
}

export interface StateStore {
  load(): SyncState | null;
  save(state: SyncState): void;
}

export type SyncResult = { ok: true; pushed: number; pulled: number; conflicts: string[] } | { ok: false; offline: boolean; error: string };

export interface Sync {
  /** Push queued files (one commit), then pull. Never throws: the result says what happened. */
  sync(): Promise<SyncResult>;
  state(): SyncState;
  /** Called after any change: a local write, a pull that changed files, a status change. */
  subscribe(listener: () => void): () => void;
  /** Settle a conflict: keep this device's text (pushed next sync) or take GitHub's. */
  resolve(path: string, keep: "mine" | "theirs"): Promise<void>;
}

/** The files the coach plugin keeps; the rest of the repo (code, docs, the coach UI) is left alone. */
export const inDataScope = (path: string): boolean =>
  path === ".coach.json" || path === "exercises.md" || path === "exercises.app.json" || path === "gym.md" || path.startsWith("athletes/");

const EMPTY: SyncState = { head: null, manifest: {}, pending: {}, conflicts: {}, lastSync: null, lastError: null };

export interface SyncedFsOptions {
  inScope?: (path: string) => boolean;
  now?: () => Date;
  /** Shown in commit messages, e.g. "Android". */
  device?: string;
}

/** Commit message for a batch: the log days it touches, or a file count. */
export function commitMessage(paths: string[], device?: string): string {
  const days = [...new Set(paths.map((p) => /\/log\/(\d{4}-\d{2}-\d{2})\.md$/.exec(p)?.[1]).filter((d): d is string => !!d))].sort();
  const what = days.length && days.length === paths.length ? `Log ${days.join(", ")}` : days.length ? `Log ${days.join(", ")} and ${paths.length - days.length} more file${paths.length - days.length === 1 ? "" : "s"}` : `Update ${paths.length === 1 ? paths[0] : `${paths.length} files`}`;
  return `${what}${device ? ` (TallyLift, ${device})` : " (TallyLift)"}`;
}

export function syncedFs(local: DataFs, api: RepoApi, store: StateStore, options: SyncedFsOptions = {}): DataFs & Sync {
  const inScope = options.inScope ?? inDataScope;
  const now = options.now ?? (() => new Date());
  let state: SyncState = { ...EMPTY, ...(store.load() ?? {}) };
  const listeners = new Set<() => void>();
  const save = (patch: Partial<SyncState>) => {
    state = { ...state, ...patch };
    store.save(state);
    listeners.forEach((l) => l());
  };
  const markPending = (path: string) => {
    if (!inScope(path) || path in state.pending || path in state.conflicts) return void listeners.forEach((l) => l());
    save({ pending: { ...state.pending, [path]: state.manifest[path] ?? null } });
  };
  const readLocal = async (path: string) => ((await local.exists(path)) ? local.readText(path) : null);
  const writeLocal = async (path: string, text: string) => {
    const dir = path.split("/").slice(0, -1).join("/");
    if (dir) await local.mkdirp(dir);
    await local.writeText(path, text);
  };
  const shaOf = async (text: string | null) => (text === null ? null : gitBlobSha(text));

  async function pull(head: Head): Promise<number> {
    if (head.commit === state.head) return 0;
    const remote = await api.tree(head.tree);
    const manifest = { ...state.manifest };
    let pulled = 0;
    for (const [path, sha] of remote) {
      if (!inScope(path) || path in state.pending || path in state.conflicts || manifest[path] === sha) continue;
      if ((await shaOf(await readLocal(path))) !== sha) {
        await writeLocal(path, await api.blob(sha));
        pulled++;
      }
      manifest[path] = sha;
    }
    for (const path of Object.keys(manifest)) {
      if (remote.has(path) || path in state.pending || path in state.conflicts) continue;
      await local.remove(path); // deleted on GitHub
      delete manifest[path];
      pulled++;
    }
    save({ manifest, head: head.commit });
    return pulled;
  }

  /** One attempt: build a commit from the queue on top of `head`. Returns null when the branch moved meanwhile. */
  async function pushOnce(head: Head): Promise<{ pushed: number; conflicts: string[] } | null> {
    const remote = await api.tree(head.tree);
    const changes: FileChange[] = [];
    const settled: Record<string, string | null> = {}; // path → GitHub sha once this push lands
    const pending = { ...state.pending };
    const conflicts = { ...state.conflicts };
    const found: string[] = [];
    for (const [path, base] of Object.entries(state.pending)) {
      const mine = await readLocal(path);
      const mineSha = await shaOf(mine);
      const theirSha = remote.get(path) ?? null;
      if (mineSha === theirSha) {
        settled[path] = theirSha; // already the same on GitHub
        continue;
      }
      if (theirSha === base) {
        changes.push({ path, text: mine });
        settled[path] = mineSha;
        continue;
      }
      // GitHub's copy changed since this device read it.
      const theirs = theirSha === null ? null : await api.blob(theirSha);
      const merged = mine !== null && theirs !== null ? merge3(base === null ? "" : await api.blob(base), mine, theirs) : null;
      if (merged === null) {
        conflicts[path] = theirSha;
        delete pending[path];
        found.push(path);
        continue;
      }
      await writeLocal(path, merged);
      pending[path] = theirSha; // the merge already holds GitHub's change: it is the new base
      const mergedSha = await gitBlobSha(merged);
      if (mergedSha !== theirSha) changes.push({ path, text: merged });
      settled[path] = mergedSha;
    }
    if (changes.length) {
      const commit = await api.commit(head, changes, commitMessage(changes.map((c) => c.path), options.device));
      if (!(await api.moveBranch(commit))) {
        save({ pending, conflicts });
        return null;
      }
    }
    // Done: drop each file from the queue unless it was written again while this push ran.
    const manifest = { ...state.manifest };
    for (const [path, sha] of Object.entries(settled)) {
      if (sha === null) delete manifest[path];
      else manifest[path] = sha;
      if ((await shaOf(await readLocal(path))) === sha) delete pending[path];
      else pending[path] = sha;
    }
    save({ manifest, pending, conflicts });
    return { pushed: changes.length, conflicts: found };
  }

  let running: Promise<SyncResult> | null = null;
  async function runSync(): Promise<SyncResult> {
    try {
      let pushed = 0;
      let conflicts: string[] = [];
      for (let attempt = 0; Object.keys(state.pending).length; attempt++) {
        if (attempt === 3) throw new Error("GitHub kept changing while syncing. Try again in a minute.");
        const r = await pushOnce(await api.head());
        if (r) {
          pushed += r.pushed;
          conflicts = r.conflicts;
          break;
        }
      }
      const pulled = await pull(await api.head());
      save({ lastSync: now().toISOString(), lastError: null });
      return { ok: true, pushed, pulled, conflicts };
    } catch (e) {
      const offline = isOffline(e);
      const error = offline ? "Offline: changes are kept on this device and sync later." : e instanceof Error ? e.message : String(e);
      save({ lastError: error });
      return { ok: false, offline, error };
    }
  }

  return {
    readText: (p) => local.readText(p),
    list: (d) => local.list(d),
    exists: (p) => local.exists(p),
    mkdirp: (d) => local.mkdirp(d),
    async writeText(path, text) {
      await local.writeText(path, text);
      markPending(path);
    },
    async remove(path) {
      const had = await local.exists(path);
      await local.remove(path);
      if (had || path in state.manifest) markPending(path);
    },

    sync() {
      // One sync at a time; a call during a sync waits for it and then runs again, so nothing written meanwhile is missed.
      const next = (running ?? Promise.resolve()).then(() => runSync());
      const mine = next.finally(() => {
        if (running === mine) running = null;
      });
      running = mine;
      return mine;
    },
    state: () => state,
    subscribe(listener) {
      listeners.add(listener);
      return () => void listeners.delete(listener);
    },
    async resolve(path, keep) {
      if (!(path in state.conflicts)) return;
      const theirSha = state.conflicts[path] ?? null;
      const conflicts = { ...state.conflicts };
      delete conflicts[path];
      if (keep === "mine") {
        save({ conflicts, pending: { ...state.pending, [path]: theirSha } });
        return;
      }
      const manifest = { ...state.manifest };
      if (theirSha === null) {
        await local.remove(path);
        delete manifest[path];
      } else {
        await writeLocal(path, await api.blob(theirSha));
        manifest[path] = theirSha;
      }
      save({ conflicts, manifest });
    },
  };
}
