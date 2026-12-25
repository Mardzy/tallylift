// Connecting GitHub from inside the app (#761): first pull, then the repository becomes the data folder.
import { QueryClientProvider } from '@tanstack/react-query';
import { act, cleanup, renderHook } from '@testing-library/react';
import type * as React from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import * as github from '../../data/github-sync';
import { useDataFolderStore } from '../../shared/storage/useDataFolderStore';
import { createQueryClient } from '../queryClient';
import { StoreProvider } from '../StoreProvider';
import { useStoreContext } from '../storeContext';
import { useConnectGitHubState } from './useConnectGitHubState';

vi.mock('../../data/github-sync', async importOriginal => ({
  ...(await importOriginal<typeof import('../../data/github-sync')>()),
  githubFs: vi.fn(),
  disconnect: vi.fn(async () => undefined),
}));

const config = { owner: 'me', repo: 'training', branch: 'main', token: 't' };
const wrapper = ({ children }: { children: React.ReactNode }) => (
  <QueryClientProvider client={createQueryClient()}>
    <StoreProvider>{children}</StoreProvider>
  </QueryClientProvider>
);
const setup = () =>
  renderHook(() => ({ connect: useConnectGitHubState(), dir: useStoreContext(s => s.dir) }), { wrapper });
const fakeFs = (sync: unknown, exists = true) =>
  ({
    sync: vi.fn(async () => sync),
    exists: vi.fn(async () => exists),
    writeText: vi.fn(async () => undefined),
  }) as never;

beforeEach(() => {
  localStorage.clear();
  useDataFolderStore.setState({ dir: '/local/folder', demoFiles: null });
  vi.mocked(github.disconnect).mockClear();
});
afterEach(cleanup);

describe('useConnectGitHubState', () => {
  it('opens the repository as the data folder after the first pull', async () => {
    vi.mocked(github.githubFs).mockReturnValue(fakeFs({ ok: true }));
    const { result } = setup();
    await act(() => result.current.connect(config));
    expect(result.current.dir).toBe(github.dirFor(config));
  });

  it('writes .coach.json into an empty repository', async () => {
    const fs = fakeFs({ ok: true }, false);
    vi.mocked(github.githubFs).mockReturnValue(fs);
    const { result } = setup();
    await act(() => result.current.connect(config));
    expect((fs as unknown as { writeText: ReturnType<typeof vi.fn> }).writeText).toHaveBeenCalledWith(
      '.coach.json',
      expect.any(String),
    );
  });

  it('forgets the token, keeps the current folder and throws the sync error when the first pull fails', async () => {
    vi.mocked(github.githubFs).mockReturnValue(fakeFs({ ok: false, error: 'Bad credentials' }));
    const { result } = setup();
    await act(async () => {
      await expect(result.current.connect(config)).rejects.toThrow('Bad credentials');
    });
    expect(github.disconnect).toHaveBeenCalledOnce();
    expect(result.current.dir).toBe('/local/folder');
  });
});
