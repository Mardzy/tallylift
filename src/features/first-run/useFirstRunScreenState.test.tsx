import { act, cleanup, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { DISCLAIMER_VERSION } from '../../shared/disclaimer';
import { useFirstRunScreenState } from './useFirstRunScreenState';
import type { FirstRunProps } from './types';

const props = (over: Partial<FirstRunProps> = {}): FirstRunProps => ({
  canPickFolder: true,
  onSample: vi.fn().mockResolvedValue(undefined),
  onFolder: vi.fn().mockResolvedValue(undefined),
  onStart: vi.fn().mockResolvedValue(undefined),
  renderGitHub: () => null,
  restoreTarget: vi.fn(),
  onRestored: vi.fn(),
  ...over,
});

beforeEach(() => localStorage.clear());
afterEach(cleanup);

describe('useFirstRunScreenState', () => {
  it('starts on the welcome, and Get started records the agreement and moves on', () => {
    const { result } = renderHook(() => useFirstRunScreenState(props()));
    expect(result.current.screen).toBe('welcome');
    expect(localStorage.getItem('tallylift.disclaimer')).toBeNull();
    act(() => result.current.getStarted());
    expect(result.current.screen).toBe('start');
    expect(JSON.parse(localStorage.getItem('tallylift.disclaimer')!).version).toBe(DISCLAIMER_VERSION);
  });

  it('goes to GitHub and back to the start choices from the GitHub screen', () => {
    let back: () => void = vi.fn();
    const { result } = renderHook(() =>
      useFirstRunScreenState(
        props({
          renderGitHub: onBack => {
            back = onBack;
            return null;
          },
        }),
      ),
    );
    act(() => result.current.toGitHub());
    expect(result.current.screen).toBe('github');
    act(() => back());
    expect(result.current.screen).toBe('start');
  });

  it('starts with the builder or empty, each with a coach file for "me"', async () => {
    const p = props();
    const { result } = renderHook(() => useFirstRunScreenState(p));
    await act(async () => result.current.build());
    await act(async () => result.current.startEmpty());
    expect(p.onStart).toHaveBeenNthCalledWith(
      1,
      expect.objectContaining({ '.coach.json': expect.any(String) }),
      'wizard',
    );
    expect(p.onStart).toHaveBeenNthCalledWith(
      2,
      expect.objectContaining({ '.coach.json': expect.any(String) }),
      'empty',
    );
  });

  it('shows why a start failed, and clears it on the next try', async () => {
    const onSample = vi.fn().mockRejectedValueOnce(new Error('no disk')).mockResolvedValue(undefined);
    const { result } = renderHook(() => useFirstRunScreenState(props({ onSample })));
    await act(async () => result.current.trySample());
    expect(result.current.error).toBe('no disk');
    await act(async () => result.current.trySample());
    expect(result.current.error).toBeNull();
  });

  it('clears a failed start when going back to the welcome screen', async () => {
    const onSample = vi.fn().mockRejectedValue(new Error('no disk'));
    const { result } = renderHook(() => useFirstRunScreenState(props({ onSample })));
    await act(async () => result.current.trySample());
    act(() => result.current.toWelcome());
    expect(result.current.error).toBeNull();
    expect(result.current.screen).toBe('welcome');
  });

  it('offers the folder only where one can be picked, and not on Android', () => {
    expect(renderHook(() => useFirstRunScreenState(props({ canPickFolder: false }))).result.current.canPickFolder).toBe(
      false,
    );
    expect(renderHook(() => useFirstRunScreenState(props())).result.current.canPickFolder).toBe(true);
    vi.spyOn(navigator, 'userAgent', 'get').mockReturnValue('Mozilla/5.0 (Linux; Android 14)');
    expect(renderHook(() => useFirstRunScreenState(props())).result.current.canPickFolder).toBe(false);
    vi.restoreAllMocks();
  });
});
