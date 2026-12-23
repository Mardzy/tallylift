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
const event = { preventDefault: vi.fn() } as unknown as React.BaseSyntheticEvent;

beforeEach(() => {
  vi.mocked(github.connect).mockReset().mockResolvedValue(undefined);
  onConnected.mockReset().mockResolvedValue(undefined);
  onBack.mockReset();
});
afterEach(cleanup);

describe('useGitHubSetupState', () => {
  it('starts on the main branch with nothing typed and no error', () => {
    const { result } = renderHook(() => useGitHubSetupState({ onConnected, onBack }));
    expect(result.current.control._defaultValues).toEqual({ repo: '', branch: 'main', token: '' });
    expect(result.current.error).toBeNull();
    expect(result.current.busy).toBe(false);
  });

  it('connects nothing while the fields are empty', async () => {
    const { result } = renderHook(() => useGitHubSetupState({ onConnected, onBack }));
    await act(async () => result.current.submit(event));
    expect(github.connect).not.toHaveBeenCalled();
    expect(onConnected).not.toHaveBeenCalled();
    expect(event.preventDefault).toHaveBeenCalled();
  });

  it('goes back', () => {
    const { result } = renderHook(() => useGitHubSetupState({ onConnected, onBack }));
    result.current.back();
    expect(onBack).toHaveBeenCalledOnce();
  });
});
