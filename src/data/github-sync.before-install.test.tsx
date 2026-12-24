import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const pending = vi.hoisted(() => ({ value: {} as Record<string, true> }));
const syncs = vi.hoisted(() => ({ count: 0 }));
vi.mock('../../lib/store/synced-fs', () => ({
  syncedFs: () => ({
    sync: async () => {
      syncs.count++;
      return { ok: true, pushed: 0, pulled: 0, conflicts: [] };
    },
    state: () => ({ pending: pending.value }),
    subscribe: () => () => undefined,
  }),
}));

beforeEach(() => {
  localStorage.clear();
  vi.resetModules();
  pending.value = {};
  syncs.count = 0;
  vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('offline'))); // the release check after the first pull
});
afterEach(() => vi.unstubAllGlobals());

async function start() {
  const github = await import('./github-sync');
  github.useGitHubConfigStore.setState({ config: { owner: 'o', repo: 'r', branch: 'main', token: 't' } });
  github.githubFs(() => undefined);
  const { syncBeforeInstall } = await import('../shared/sync');
  await vi.waitFor(() => expect(syncs.count).toBe(1)); // the first pull
  return { github, syncBeforeInstall };
}

describe('GitHub sync and the in-app update', () => {
  it('registers a push that runs only when changes are waiting', async () => {
    const { syncBeforeInstall } = await start();
    await syncBeforeInstall();
    expect(syncs.count).toBe(1); // nothing pending: no extra sync
    pending.value = { 'log/a.md': true };
    await syncBeforeInstall();
    expect(syncs.count).toBe(2);
  });

  it('clears the push when sync is disconnected', async () => {
    const { github, syncBeforeInstall } = await start();
    vi.doMock('../shared/secrets', () => ({ getSecretStore: () => ({ remove: async () => undefined }) }));
    await github.disconnect().catch(() => undefined);
    pending.value = { 'log/a.md': true };
    await syncBeforeInstall();
    expect(syncs.count).toBe(1);
  });
});
