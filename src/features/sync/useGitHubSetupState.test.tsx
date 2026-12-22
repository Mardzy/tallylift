import { act, cleanup, renderHook } from '@testing-library/react';
import type * as React from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import * as github from '../../data/github-sync';
import { useGitHubSetupState } from './useGitHubSetupState';

vi.mock('../../data/github-sync', async importOriginal => ({
  ...(await importOriginal<typeof import('../../data/github-sync')>()),
  connect: vi.fn(),
}));

const onConnected = vi.fn();
const onBack = vi.fn();
const event = { preventDefault: vi.fn() } as unknown as React.SyntheticEvent;
const type = (change: (e: never, d: { value: string }) => void, value: string) =>
  act(() => change(undefined as never, { value }));

beforeEach(() => {
  vi.mocked(github.connect).mockReset().mockResolvedValue(undefined);
  onConnected.mockReset().mockResolvedValue(undefined);
  onBack.mockReset();
});
afterEach(cleanup);

describe('useGitHubSetupState', () => {
  it('starts on the main branch with nothing typed', () => {
    const { result } = renderHook(() => useGitHubSetupState({ onConnected, onBack }));
    expect([result.current.repo, result.current.branch, result.current.token]).toEqual(['', 'main', '']);
    expect(result.current.error).toBeNull();
  });

  it('asks for owner/name before anything else', async () => {
    const { result } = renderHook(() => useGitHubSetupState({ onConnected, onBack }));
    type(result.current.changeRepo, 'training');
    await act(async () => result.current.submit(event));
    expect(result.current.error).toBe('Enter the repository as owner/name, for example "me/training".');
    expect(github.connect).not.toHaveBeenCalled();
  });

  it('asks for the token', async () => {
    const { result } = renderHook(() => useGitHubSetupState({ onConnected, onBack }));
    type(result.current.changeRepo, 'me/training');
    await act(async () => result.current.submit(event));
    expect(result.current.error).toBe('Paste a GitHub token.');
  });

  it('checks the token, then hands the config on, with the branch trimmed and defaulting to main', async () => {
    const { result } = renderHook(() => useGitHubSetupState({ onConnected, onBack }));
    type(result.current.changeRepo, 'me/training');
    type(result.current.changeBranch, '  ');
    type(result.current.changeToken, ' github_pat_x ');
    await act(async () => result.current.submit(event));
    const config = { owner: 'me', repo: 'training', branch: 'main', token: 'github_pat_x' };
    expect(github.connect).toHaveBeenCalledWith(config);
    expect(onConnected).toHaveBeenCalledWith(config);
    expect(result.current.busy).toBe(false);
    expect(event.preventDefault).toHaveBeenCalled();
  });

  it('shows why a token was refused, and saves nothing', async () => {
    vi.mocked(github.connect).mockRejectedValue(new Error("GitHub didn't accept that token."));
    const { result } = renderHook(() => useGitHubSetupState({ onConnected, onBack }));
    type(result.current.changeRepo, 'me/training');
    type(result.current.changeToken, 'bad');
    await act(async () => result.current.submit(event));
    expect(result.current.error).toBe("GitHub didn't accept that token.");
    expect(onConnected).not.toHaveBeenCalled();
  });

  it('goes back', () => {
    const { result } = renderHook(() => useGitHubSetupState({ onConnected, onBack }));
    result.current.back();
    expect(onBack).toHaveBeenCalledOnce();
  });
});
