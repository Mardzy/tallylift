import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { SyncResult } from '../../lib/store/synced-fs';

const syncResult = vi.hoisted(() => ({ value: { ok: true, pushed: 0, pulled: 0, conflicts: [] } as SyncResult }));
vi.mock('../../lib/store/synced-fs', () => ({
  syncedFs: () => ({
    sync: async () => syncResult.value,
    state: () => ({ pending: {} }),
    subscribe: () => () => undefined,
  }),
}));

const NEWER = JSON.stringify([
  { tag_name: 'v99.0.0', html_url: 'https://github.com/Mardzy/tallylift/releases/tag/v99.0.0', draft: false },
]);

beforeEach(() => {
  localStorage.clear();
  vi.resetModules();
});
afterEach(() => vi.unstubAllGlobals());

async function start() {
  const { githubFs, useGitHubConfigStore } = await import('./github-sync');
  useGitHubConfigStore.setState({ config: { owner: 'o', repo: 'r', branch: 'main', token: 't' } });
  const { useUpdateStore } = await import('../shared/updates');
  return { fs: githubFs(() => undefined)!, store: useUpdateStore };
}

describe('GitHub sync and the update check', () => {
  it('looks for a new release after a sync, and leaves the sync result as it was', async () => {
    const fetchFn = vi.fn(async () => new Response(NEWER));
    vi.stubGlobal('fetch', fetchFn);
    const { fs, store } = await start();
    await vi.waitFor(() => expect(store.getState().available?.version).toBe('99.0.0'));
    expect(await fs.sync()).toBe(syncResult.value);
    expect(fetchFn).toHaveBeenCalledTimes(1); // the second sync is inside 24 hours
  });

  it('still returns the sync result when the check cannot reach GitHub', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('offline')));
    const { fs } = await start();
    expect(await fs.sync()).toBe(syncResult.value);
  });

  it('makes no check when the sync failed', async () => {
    syncResult.value = { ok: false, offline: true, error: 'offline' };
    const fetchFn = vi.fn();
    vi.stubGlobal('fetch', fetchFn);
    const { fs } = await start();
    await fs.sync();
    expect(fetchFn).not.toHaveBeenCalled();
    syncResult.value = { ok: true, pushed: 0, pulled: 0, conflicts: [] };
  });

  it('forgets the found release when sync is disconnected', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => new Response(NEWER)),
    );
    const { store } = await start();
    await vi.waitFor(() => expect(store.getState().available).not.toBeNull());
    const { disconnect } = await import('./github-sync');
    vi.doMock('../shared/secrets', () => ({ getSecretStore: () => ({ remove: async () => undefined }) }));
    await disconnect().catch(() => undefined);
    expect(store.getState().available).toBeNull();
  });
});
