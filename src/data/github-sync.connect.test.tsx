import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { connect, PublicRepositoryError, useGitHubConfigStore, type GitHubConfig } from './github-sync';

const set = vi.fn(async () => undefined);
vi.mock('../shared/secrets', async importOriginal => ({
  ...(await importOriginal<typeof import('../shared/secrets')>()),
  getSecretStore: () => ({ get: vi.fn(), set, remove: vi.fn() }),
}));

const config: GitHubConfig = { owner: 'me', repo: 'open', branch: 'main', token: 'github_pat_x' };

/** A GitHub whose repository answers with this `private` flag and accepts the token and the write probe. */
function githubSays(isPrivate: boolean) {
  vi.stubGlobal(
    'fetch',
    vi.fn(async (url: string) => {
      const body = url.endsWith('/branches/main')
        ? { name: 'main' }
        : url.endsWith('/git/blobs')
          ? { sha: 'b' }
          : { permissions: { push: true }, private: isPrivate };
      return new Response(JSON.stringify(body), { status: 200 });
    }),
  );
}

beforeEach(() => {
  set.mockClear();
  localStorage.clear();
  useGitHubConfigStore.setState({ config: null });
});
afterEach(() => vi.unstubAllGlobals());

describe('connect and public repositories', () => {
  it('refuses a public repository and saves nothing: no token, no repo, not connected', async () => {
    githubSays(false);
    await expect(connect(config)).rejects.toBeInstanceOf(PublicRepositoryError);
    expect(set).not.toHaveBeenCalled();
    expect(localStorage.getItem('tallylift.github')).toBeNull();
    expect(useGitHubConfigStore.getState().config).toBeNull();
  });

  it('connects a public repository once allowPublic is given', async () => {
    githubSays(false);
    await connect(config, { allowPublic: true });
    expect(set).toHaveBeenCalledWith('githubToken', 'github_pat_x');
    expect(useGitHubConfigStore.getState().config).toEqual(config);
  });

  it('connects a private repository without asking', async () => {
    githubSays(true);
    await connect(config);
    expect(set).toHaveBeenCalledOnce();
    expect(useGitHubConfigStore.getState().config).toEqual(config);
  });
});
