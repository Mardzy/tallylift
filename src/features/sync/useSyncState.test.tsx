import { act, cleanup, renderHook, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import * as github from '../../data/github-sync';
import { invalidateAll } from '../../data/hooks';
import { setSettings } from '../../shared/settings';
import { fakeSyncFs, queryWrapper, syncState } from './syncTestKit';
import { useSyncState } from './useSyncState';

vi.mock('../../data/hooks', async importOriginal => ({
  ...(await importOriginal<typeof import('../../data/hooks')>()),
  invalidateAll: vi.fn(async () => undefined),
}));
vi.mock('../../data/github-sync', async importOriginal => ({
  ...(await importOriginal<typeof import('../../data/github-sync')>()),
  useSync: vi.fn(),
  disconnect: vi.fn(async () => undefined),
  isRepoPublic: vi.fn(async () => false),
}));

const DIR = 'github:me/training@main';
let fs = fakeSyncFs();
const changeFolder = vi.fn();
const options = { dir: DIR, changeFolder, back: '#/more' };

function running(state = syncState()) {
  vi.mocked(github.useSync).mockReturnValue({ fs: fs as never, state });
}

beforeEach(() => {
  fs = fakeSyncFs();
  vi.mocked(invalidateAll).mockClear();
  changeFolder.mockClear();
  vi.mocked(github.disconnect).mockClear();
  vi.mocked(github.isRepoPublic).mockReset().mockResolvedValue(false);
  github.useGitHubConfigStore.setState({ config: { owner: 'me', repo: 'training', branch: 'main', token: 't' } });
  location.hash = '#/more/sync';
  running();
});
afterEach(() => {
  cleanup();
  setSettings({ leftHanded: false });
});

describe('useSyncState', () => {
  it('flags a public repository once GitHub says so, and a private one or an unanswered check never', async () => {
    vi.mocked(github.isRepoPublic).mockResolvedValue(true);
    const open = renderHook(() => useSyncState(options), { wrapper: queryWrapper });
    expect(open.result.current.publicRepo).toBe(false);
    await waitFor(() => expect(open.result.current.publicRepo).toBe(true));
    cleanup();
    vi.mocked(github.isRepoPublic).mockRejectedValue(new TypeError('offline'));
    const offline = renderHook(() => useSyncState(options), { wrapper: queryWrapper });
    await waitFor(() => expect(github.isRepoPublic).toHaveBeenCalledTimes(2));
    expect(offline.result.current.publicRepo).toBe(false);
  });

  it('names the repository and shows the status of the sync', () => {
    const { result } = renderHook(() => useSyncState(options), { wrapper: queryWrapper });
    expect(result.current.connected).toBe(true);
    expect(result.current.repo).toBe('me/training · main');
    expect(result.current.status?.kind).toBe('synced');
    expect(result.current.back).toBe('#/more');
  });

  it('is not connected when the data folder is not a GitHub repository, and stays where it is', () => {
    const { result } = renderHook(() => useSyncState({ ...options, dir: '/some/folder' }), { wrapper: queryWrapper });
    expect(result.current.connected).toBe(false);
    expect(location.hash).toBe('#/more/sync');
  });

  it('lists the files that need a choice and the set-aside copies', async () => {
    fs.copies.mockResolvedValue([
      { file: 'f1', path: 'athletes/me/log/2026-12-01.md', at: '2026-12-02T09:00:00.000Z' },
    ]);
    running(syncState({ conflicts: { 'athletes/me/log/2026-12-02.md': 'abc' } }));
    const { result } = renderHook(() => useSyncState(options), { wrapper: queryWrapper });
    expect(result.current.conflicts.map(c => c.path)).toEqual(['athletes/me/log/2026-12-02.md']);
    await waitFor(() => expect(result.current.copies.map(c => c.file)).toEqual(['f1']));
  });

  it('syncs now, and reads the data again when something was pulled', async () => {
    fs.sync.mockResolvedValue({ ok: true, pulled: true });
    const { result } = renderHook(() => useSyncState(options), { wrapper: queryWrapper });
    await act(async () => result.current.syncNow());
    expect(fs.sync).toHaveBeenCalledOnce();
    expect(invalidateAll).toHaveBeenCalledOnce();
    expect(result.current.busy).toBe(false);
  });

  it('does not read the data again when nothing was pulled', async () => {
    const { result } = renderHook(() => useSyncState(options), { wrapper: queryWrapper });
    await act(async () => result.current.syncNow());
    expect(invalidateAll).not.toHaveBeenCalled();
  });

  it('keeping mine settles the file and then syncs it', async () => {
    const { result } = renderHook(() => useSyncState(options), { wrapper: queryWrapper });
    await act(async () => result.current.keep('exercises.md', 'mine'));
    expect(fs.resolve).toHaveBeenCalledWith('exercises.md', 'mine');
    expect(fs.sync).toHaveBeenCalledOnce();
    expect(invalidateAll).toHaveBeenCalled();
  });

  it("keeping GitHub's settles the file without syncing", async () => {
    const { result } = renderHook(() => useSyncState(options), { wrapper: queryWrapper });
    await act(async () => result.current.keep('exercises.md', 'theirs'));
    expect(fs.resolve).toHaveBeenCalledWith('exercises.md', 'theirs');
    expect(fs.sync).not.toHaveBeenCalled();
  });

  it('puts a copy back, which changes the data, and deletes one, which does not', async () => {
    const { result } = renderHook(() => useSyncState(options), { wrapper: queryWrapper });
    await act(async () => result.current.putBack('f1'));
    expect(fs.restoreCopy).toHaveBeenCalledWith('f1');
    expect(invalidateAll).toHaveBeenCalledOnce();
    await act(async () => result.current.deleteCopy('f2'));
    expect(fs.deleteCopy).toHaveBeenCalledWith('f2');
    expect(invalidateAll).toHaveBeenCalledOnce();
  });

  it('says so when a choice does not work, and clears it on the next try', async () => {
    fs.resolve.mockRejectedValueOnce(new Error('disk full'));
    const { result } = renderHook(() => useSyncState(options), { wrapper: queryWrapper });
    await act(async () => result.current.keep('exercises.md', 'theirs'));
    expect(result.current.failure).toBe('That did not work. Try again.');
    await act(async () => result.current.keep('exercises.md', 'theirs'));
    expect(result.current.failure).toBeNull();
  });

  it('asks before disconnecting, then removes the token and leaves the data folder', async () => {
    running(syncState({ pending: { 'a.md': null, 'b.md': null } }));
    const { result } = renderHook(() => useSyncState(options), { wrapper: queryWrapper });
    act(() => result.current.askDisconnect());
    expect(result.current.confirming).toBe(true);
    expect(result.current.pending).toBe(2);
    act(() => result.current.cancelDisconnect());
    expect(github.disconnect).not.toHaveBeenCalled();
    act(() => result.current.askDisconnect());
    act(() => result.current.confirmDisconnect());
    expect(github.disconnect).toHaveBeenCalledOnce();
    await waitFor(() => expect(changeFolder).toHaveBeenCalledOnce());
    expect(result.current.confirming).toBe(false);
  });

  it('stays on the screen with a message when the secret store cannot delete the token', async () => {
    vi.mocked(github.disconnect).mockRejectedValueOnce(new Error('keystore'));
    const { result } = renderHook(() => useSyncState(options), { wrapper: queryWrapper });
    act(() => result.current.confirmDisconnect());
    await waitFor(() => expect(result.current.failure).toBe('That did not work. Try again.'));
    expect(changeFolder).not.toHaveBeenCalled();
  });

  it('mirrors in left-handed mode', () => {
    const { result } = renderHook(() => useSyncState(options), { wrapper: queryWrapper });
    expect(result.current.mirrored).toBe(false);
    act(() => setSettings({ leftHanded: true }));
    expect(result.current.mirrored).toBe(true);
  });
});

describe('useSyncState when the sync itself fails', () => {
  it('shows a message instead of an unhandled rejection, and stops being busy', async () => {
    fs.sync.mockRejectedValueOnce(new Error('boom'));
    const { result } = renderHook(() => useSyncState(options), { wrapper: queryWrapper });
    await act(async () => result.current.syncNow());
    expect(result.current.failure).toBe('The sync did not run. Try again.');
    expect(result.current.busy).toBe(false);
  });
});
