// GitHub sync in the app: where the token and repo are kept, the local copy, and when to sync.
//
// The token and repo live in this device's storage only (never in the data folder, which is what syncs). In the
// browser build that is localStorage, readable by any script on the page's origin; on Android it is app-private.
// The local copy is app storage in Tauri (Android, desktop) and localStorage in the browser.
// Sync runs on start, when the app goes to the background, 10 minutes after the last change, and on "Sync now".
import { isTauri } from "@tauri-apps/api/core";
import { appDataDir, join } from "@tauri-apps/api/path";
import { useSyncExternalStore } from "react";
import type { DataFs } from "../../lib/store/fs-store";
import { githubApi, type RepoRef } from "../../lib/store/github-api";
import { memoryFs } from "../../lib/store/memory-fs";
import { syncedFs, type Sync, type SyncState } from "../../lib/store/synced-fs";
import { tauriFs } from "./tauri-fs";

export interface GitHubConfig extends RepoRef {
  token: string;
}

const CONFIG = "tallylift.github";
/** Per repo and branch, so a disconnect keeps the queue and local copy, and another repo never mixes with them. */
const repoId = (c: RepoRef) => `${c.owner}/${c.repo}@${c.branch}`;
const STATE = (c: RepoRef) => `tallylift.githubSync:${repoId(c)}`;
const FILES = (c: RepoRef) => `tallylift.githubFiles:${repoId(c)}`;
/** The data-folder value in Shell for a synced store: "github:owner/repo@branch". */
export const dirFor = (c: RepoRef): string => `github:${c.owner}/${c.repo}@${c.branch}`;
export const isGitHubDir = (dir: string): boolean => dir.startsWith("github:");
const IDLE_MS = 10 * 60 * 1000;

export function getConfig(): GitHubConfig | null {
  try {
    const c = JSON.parse(localStorage.getItem(CONFIG) ?? "null") as GitHubConfig | null;
    return c?.token && c.owner && c.repo ? { ...c, branch: c.branch || "main" } : null;
  } catch {
    return null;
  }
}

/** Check the token can push to the repo, then save it. Throws a readable error. */
export async function connect(config: GitHubConfig): Promise<void> {
  await githubApi(config, config.token).checkAccess();
  localStorage.setItem(CONFIG, JSON.stringify(config));
}

/**
 * Forget the token. The local copy and the queue for this repo stay on the device: connecting the same repo again
 * syncs them, and a file the sync can't account for is shown as a conflict, never overwritten.
 */
export function disconnect(): void {
  localStorage.removeItem(CONFIG);
  active?.stop();
  active = null;
}

/** A DataFs whose root is only known after an async call (Tauri's app data dir). */
function lazyFs(make: Promise<DataFs>): DataFs {
  return {
    readText: async (p) => (await make).readText(p),
    writeText: async (p, t) => (await make).writeText(p, t),
    list: async (d) => (await make).list(d),
    exists: async (p) => (await make).exists(p),
    mkdirp: async (d) => (await make).mkdirp(d),
    remove: async (p) => (await make).remove(p),
  };
}

function localCopy(c: RepoRef): DataFs {
  if (isTauri())
    return lazyFs(appDataDir().then(async (d) => tauriFs(await join(d, "github", c.owner, c.repo, encodeURIComponent(c.branch)))));
  const fs = memoryFs((JSON.parse(localStorage.getItem(FILES(c)) ?? "null") as Record<string, string> | null) ?? {});
  const keep = () => localStorage.setItem(FILES(c), JSON.stringify(fs.files));
  const write = fs.writeText;
  const remove = fs.remove;
  fs.writeText = async (p, t) => (await write(p, t), keep());
  fs.remove = async (p) => (await remove(p), keep());
  return fs;
}

const device = (): string => (/android/i.test(navigator.userAgent) ? "Android" : isTauri() ? "desktop" : "browser");

interface Active {
  fs: DataFs & Sync;
  stop: () => void;
}
let active: Active | null = null;
const listeners = new Set<() => void>();

/** The synced DataFs for the saved config (one per app run), with its sync schedule running. */
export function githubFs(onPulled: () => void): (DataFs & Sync) | null {
  const config = getConfig();
  if (!config) return null;
  if (active) return active.fs;
  const fs = syncedFs(
    localCopy(config),
    githubApi(config, config.token),
    {
      load: () => JSON.parse(localStorage.getItem(STATE(config)) ?? "null") as SyncState | null,
      save: (s) => localStorage.setItem(STATE(config), JSON.stringify(s)),
    },
    { device: device() },
  );
  let timer: ReturnType<typeof setTimeout> | undefined;
  const run = () => void fs.sync().then((r) => r.ok && r.pulled && onPulled());
  const unsub = fs.subscribe(() => {
    // Every local write (and status change) lands here: push 10 minutes after the last one.
    clearTimeout(timer);
    if (Object.keys(fs.state().pending).length) timer = setTimeout(run, IDLE_MS);
    listeners.forEach((l) => l());
  });
  const hidden = () => document.visibilityState === "hidden" && Object.keys(fs.state().pending).length && run();
  const online = () => run();
  document.addEventListener("visibilitychange", hidden);
  addEventListener("online", online);
  addEventListener("pagehide", hidden);
  run();
  active = {
    fs,
    stop: () => {
      clearTimeout(timer);
      unsub();
      document.removeEventListener("visibilitychange", hidden);
      removeEventListener("online", online);
      removeEventListener("pagehide", hidden);
    },
  };
  return fs;
}

/** Live sync status for the Settings card; null when sync isn't set up. */
export function useSync(): { fs: DataFs & Sync; state: SyncState } | null {
  const state = useSyncExternalStore(
    (cb) => (listeners.add(cb), () => void listeners.delete(cb)),
    () => active?.fs.state() ?? null,
  );
  return active && state ? { fs: active.fs, state } : null;
}
