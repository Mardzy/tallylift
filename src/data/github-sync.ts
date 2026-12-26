// GitHub sync in the app: where the token and repo are kept, the local copy, and when to sync.
//
// The repo lives in this device's localStorage and the token in the secret store (Android Keystore in the app,
// localStorage in the browser build only), never in the data folder, which is what syncs.
// The local copy is app storage in Tauri (Android, desktop) and localStorage in the browser.
// Sync runs on start, when the app goes to the background, 10 minutes after the last change, and on "Sync now".
import { isTauri } from '@tauri-apps/api/core';
import { join } from '@tauri-apps/api/path';
import { create } from 'zustand';
import type { DataFs } from '../../lib/store/fs-store';
import { githubApi, type RepoRef } from '../../lib/store/github-api';
import { memoryFs } from '../../lib/store/memory-fs';
import { syncedFs, type Sync, type SyncState } from '../../lib/store/synced-fs';
import { getSecretStore, type SecretStore } from '../shared/secrets';
import { setSyncBeforeInstall, setSyncState, useSyncStore } from '../shared/sync';
import { checkAfterSync, setUpdateState } from '../shared/updates';
import { appDataDir } from './appDataDir';
import { tauriFs } from './tauri-fs';

export interface GitHubConfig extends RepoRef {
  token: string;
}

const CONFIG = 'tallylift.github';
/** Per repo and branch, so a disconnect keeps the queue and local copy, and another repo never mixes with them. */
const repoId = (c: RepoRef) => `${c.owner}/${c.repo}@${c.branch}`;
const STATE = (c: RepoRef) => `tallylift.githubSync:${repoId(c)}`;
const FILES = (c: RepoRef) => `tallylift.githubFiles:${repoId(c)}`;
/** The data-folder value in Shell for a synced store: "github:owner/repo@branch". */
export const dirFor = (c: RepoRef): string => `github:${c.owner}/${c.repo}@${c.branch}`;
export const isGitHubDir = (dir: string): boolean => dir.startsWith('github:');
const IDLE_MS = 10 * 60 * 1000;

/** What is saved on the device for the repo: everything except the token, which lives in the secret store. */
type SavedRepo = RepoRef;

/** A saved repo (owner, repo, branch; branch defaults to main), or null. Any token in the value is ignored. */
export function toRepo(value: unknown): SavedRepo | null {
  const c = value as Partial<GitHubConfig> | null;
  return c && typeof c === 'object' && c.owner && c.repo
    ? { owner: c.owner, repo: c.repo, branch: c.branch || 'main' }
    : null;
}

/** What older versions saved under CONFIG: the bare config (before zustand) or `{ state: { config }, version }`. */
function readSaved(): { repo: SavedRepo | null; legacyToken: string | null } {
  try {
    const parsed = JSON.parse(localStorage.getItem(CONFIG) ?? 'null') as Record<string, unknown> | null;
    const wrapped = parsed && typeof parsed === 'object' && 'state' in parsed && 'version' in parsed;
    const config = wrapped ? (parsed.state as { config?: unknown } | null)?.config : parsed;
    const token = (config as { token?: unknown } | null)?.token;
    return { repo: toRepo(config), legacyToken: typeof token === 'string' && token ? token : null };
  } catch {
    return { repo: null, legacyToken: null };
  }
}

const saveRepo = (repo: SavedRepo | null): void =>
  repo
    ? localStorage.setItem(CONFIG, JSON.stringify({ state: { config: repo }, version: 2 }))
    : localStorage.removeItem(CONFIG);

const saved = readSaved();
/** A token an older version left in localStorage, kept here until it is copied into the secret store. */
let legacyToken = saved.legacyToken;

/**
 * The connected repo. Its token is in memory only: it is read from the secret store by `loadGitHubToken` at start, and
 * is '' until then (or when the store could not be read), which `getConfig` treats as not connected.
 */
export const useGitHubConfigStore = create<{ config: GitHubConfig | null }>()(() => ({
  config: saved.repo ? { ...saved.repo, token: '' } : null,
}));

/** The saved config when it has a token, or null (not connected, or the token is not loaded yet). */
export function getConfig(): GitHubConfig | null {
  const config = useGitHubConfigStore.getState().config;
  return config?.token ? config : null;
}

/** How long the app waits for the secret store at start before it opens without the token. */
export const TOKEN_LOAD_TIMEOUT_MS = 3000;

/**
 * `stale()` is true once the start gave up waiting, or the person connected or disconnected meanwhile: a late answer
 * from a stalled store must then change nothing (it could resurrect a repo or delete a token `connect` just saved).
 */
async function readToken(store: SecretStore, stale: () => boolean): Promise<void> {
  const config = useGitHubConfigStore.getState().config;
  const changed = () => stale() || useGitHubConfigStore.getState().config !== config;
  if (!config) {
    // Not connected: a token left in the store (a Disconnect that could not delete it) goes now, best effort.
    try {
      const left = await store.get('githubToken');
      if (left && !changed()) await store.remove('githubToken');
    } catch {
      // Best effort.
    }
    if (!changed()) {
      legacyToken = null;
      saveRepo(null);
    }
    return;
  }
  let token: string | null = null;
  try {
    token = await store.get('githubToken');
    if (!token && legacyToken && !changed()) {
      await store.set('githubToken', legacyToken);
      token = legacyToken;
    }
    if (changed()) return;
    legacyToken = null;
    saveRepo(toRepo(config)); // rewritten without the token
  } catch {
    token = token ?? legacyToken;
  }
  if (token && !changed()) useGitHubConfigStore.setState({ config: { ...config, token } });
}

/**
 * Read the token from the secret store, once at start, before anything opens the data folder. A token an older version
 * left in localStorage is copied to the store first and removed from localStorage only after the copy worked, so a
 * failing store never loses it (it is used from memory this run and tried again next time).
 *
 * Never rejects and never waits longer than `timeoutMs`: a store that fails or stalls leaves the app not connected for
 * this run (the data folder looks disconnected until the next start), and the old localStorage token stays put. A stalled
 * read that finishes after the timeout is ignored, so it can never overwrite what the person did meanwhile.
 */
export async function loadGitHubToken(
  store: SecretStore = getSecretStore(),
  timeoutMs: number = TOKEN_LOAD_TIMEOUT_MS,
): Promise<void> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  let gaveUp = false;
  const timeout = new Promise<void>(resolve => {
    timer = setTimeout(() => {
      gaveUp = true;
      resolve();
    }, timeoutMs);
  });
  try {
    await Promise.race([readToken(store, () => gaveUp), timeout]);
  } catch {
    // The store failed in a way readToken did not handle: open without the token.
  } finally {
    clearTimeout(timer);
  }
}

/** Thrown by `connect` for a public repository the person has not agreed to use: nothing was saved. */
export class PublicRepositoryError extends Error {
  constructor() {
    super('public repository');
  }
}

/** Whether anyone on the internet can read the connected repo. Rejects when GitHub can't be reached. */
export const isRepoPublic = (config: GitHubConfig): Promise<boolean> => githubApi(config, config.token).isPublic();

/**
 * Check the token can push to the repo, then save it to the secret store and the repo to this device. A public repo
 * throws `PublicRepositoryError` before anything is saved, unless `allowPublic`.
 */
export async function connect(config: GitHubConfig, { allowPublic = false } = {}): Promise<void> {
  const { isPublic } = await githubApi(config, config.token).checkAccess();
  if (isPublic && !allowPublic) throw new PublicRepositoryError();
  await getSecretStore().set('githubToken', config.token);
  legacyToken = null;
  saveRepo(toRepo(config));
  useGitHubConfigStore.setState({ config });
}

/**
 * Forget the token: it is deleted from the secret store and the repo from this device. The local copy and the queue
 * for this repo stay: connecting the same repo again syncs them, and a file the sync can't account for is shown as a
 * conflict, never overwritten. Rejects with a SecretStoreError when the store cannot delete it; everything else is
 * forgotten by then.
 */
export async function disconnect(): Promise<void> {
  useGitHubConfigStore.setState({ config: null });
  legacyToken = null;
  saveRepo(null);
  active?.stop();
  active = null;
  setSyncState(null);
  // The Update available row came from syncing; without sync it goes (About's manual check can bring it back).
  setUpdateState({ available: null });
  await getSecretStore().remove('githubToken');
}

/** A DataFs whose root is only known after an async call (Tauri's app data dir). */
function lazyFs(make: Promise<DataFs>): DataFs {
  return {
    readText: async p => (await make).readText(p),
    writeText: async (p, t) => (await make).writeText(p, t),
    list: async d => (await make).list(d),
    listDirs: async d => (await make).listDirs(d),
    exists: async p => (await make).exists(p),
    mkdirp: async d => (await make).mkdirp(d),
    remove: async p => (await make).remove(p),
  };
}

function localCopy(c: RepoRef): DataFs {
  if (isTauri())
    return lazyFs(
      appDataDir().then(async d => tauriFs(await join(d, 'github', c.owner, c.repo, encodeURIComponent(c.branch)))),
    );
  const fs = memoryFs((JSON.parse(localStorage.getItem(FILES(c)) ?? 'null') as Record<string, string> | null) ?? {});
  const keep = () => localStorage.setItem(FILES(c), JSON.stringify(fs.files));
  const write = fs.writeText;
  const remove = fs.remove;
  fs.writeText = async (p, t) => (await write(p, t), keep());
  fs.remove = async p => (await remove(p), keep());
  return fs;
}

const device = (): string => (/android/i.test(navigator.userAgent) ? 'Android' : isTauri() ? 'desktop' : 'browser');

interface Active {
  fs: DataFs & Sync;
  stop: () => void;
}
let active: Active | null = null;

/** The synced DataFs for the saved config (one per app run), with its sync schedule running. */
export function githubFs(onPulled: () => void): (DataFs & Sync) | null {
  const config = getConfig();
  if (!config) return null;
  if (active) return active.fs;
  const fs = syncedFs(
    localCopy(config),
    githubApi(config, config.token),
    {
      load: () => JSON.parse(localStorage.getItem(STATE(config)) ?? 'null') as SyncState | null,
      save: s => localStorage.setItem(STATE(config), JSON.stringify(s)),
    },
    { device: device() },
  );
  // Every sync run (timer, manual, first pull) ends in one look for a new release; it never changes the sync's result.
  const runSync = fs.sync.bind(fs);
  fs.sync = async () => {
    const result = await runSync();
    void checkAfterSync(result);
    return result;
  };
  let timer: ReturnType<typeof setTimeout> | undefined;
  const run = () => void fs.sync().then(r => r.ok && r.pulled && onPulled());
  const unsub = fs.subscribe(() => {
    // Every local write (and status change) lands here: push 10 minutes after the last one.
    clearTimeout(timer);
    if (Object.keys(fs.state().pending).length) timer = setTimeout(run, IDLE_MS);
    setSyncState(fs.state());
  });
  const hidden = () => document.visibilityState === 'hidden' && Object.keys(fs.state().pending).length && run();
  const online = () => run();
  document.addEventListener('visibilitychange', hidden);
  addEventListener('online', online);
  addEventListener('pagehide', hidden);
  active = {
    fs,
    stop: () => {
      clearTimeout(timer);
      unsub();
      document.removeEventListener('visibilitychange', hidden);
      removeEventListener('online', online);
      removeEventListener('pagehide', hidden);
      setSyncBeforeInstall(null);
    },
  };
  setSyncState(fs.state());
  // The raw run, not `fs.sync`: no release check is needed in the seconds before an install.
  setSyncBeforeInstall(() => (Object.keys(fs.state().pending).length ? runSync() : undefined));
  run();
  return fs;
}

/** Live sync status for the Settings card; null when sync isn't set up. */
export function useSync(): { fs: DataFs & Sync; state: SyncState } | null {
  const state = useSyncStore(s => s.state);
  return active && state ? { fs: active.fs, state } : null;
}
