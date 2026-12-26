import { act, renderHook } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import type { DictationApi } from './dictationApi';
import { useDictationState } from './useDictationState';

function fakeApi(over: Partial<DictationApi> = {}) {
  let partial: (text: string) => void = () => undefined;
  let finish: (text: string) => void = () => undefined;
  let fail: (code: string) => void = () => undefined;
  const api: DictationApi = {
    available: async () => true,
    start: onPartial => {
      partial = onPartial;
      return new Promise<string>((resolve, reject) => {
        finish = resolve;
        fail = reject;
      });
    },
    stop: vi.fn(async () => undefined),
    cancel: vi.fn(async () => undefined),
    ...over,
  };
  return { api, say: (t: string) => partial(t), finish: (t: string) => finish(t), fail: (c: string) => fail(c) };
}

describe('useDictationState', () => {
  it('is available once the plugin says so', async () => {
    const { api } = fakeApi();
    const { result } = renderHook(() => useDictationState(() => undefined, api));
    expect(result.current.available).toBe(false);
    await act(async () => undefined);
    expect(result.current.available).toBe(true);
  });

  it('is not available when asking fails', async () => {
    const { api } = fakeApi({ available: async () => Promise.reject(new Error('no plugin')) });
    const { result } = renderHook(() => useDictationState(() => undefined, api));
    await act(async () => undefined);
    expect(result.current.available).toBe(false);
  });

  it('reports the words so far, then the whole phrase, and stops listening', async () => {
    const { api, say, finish } = fakeApi();
    const heard: [string, boolean][] = [];
    const { result } = renderHook(() => useDictationState((t, f) => heard.push([t, f]), api));
    act(() => result.current.toggle());
    expect(result.current.listening).toBe(true);
    act(() => say('80 for'));
    await act(async () => finish('80 for 8'));
    expect(heard).toEqual([
      ['80 for', false],
      ['80 for 8', true],
    ]);
    expect(result.current.listening).toBe(false);
  });

  it('a second tap asks the plugin to stop and keep what was heard', () => {
    const { api } = fakeApi();
    const { result } = renderHook(() => useDictationState(() => undefined, api));
    act(() => result.current.toggle());
    act(() => result.current.toggle());
    expect(api.stop).toHaveBeenCalledOnce();
    expect(result.current.listening).toBe(true);
  });

  it('keeps an error code, and the next try clears it', async () => {
    const { api, fail } = fakeApi();
    const { result } = renderHook(() => useDictationState(() => undefined, api));
    act(() => result.current.toggle());
    await act(async () => fail('ERR_NO_SPEECH'));
    expect(result.current.error).toBe('ERR_NO_SPEECH');
    expect(result.current.listening).toBe(false);
    act(() => result.current.toggle());
    expect(result.current.error).toBeNull();
  });

  it('does not show a cancel as an error', async () => {
    const { api, fail } = fakeApi();
    const { result } = renderHook(() => useDictationState(() => undefined, api));
    act(() => result.current.toggle());
    await act(async () => fail('ERR_CANCELLED'));
    expect(result.current.error).toBeNull();
  });

  it('cancels a phrase still being heard when it unmounts', () => {
    const { api } = fakeApi();
    const { result, unmount } = renderHook(() => useDictationState(() => undefined, api));
    act(() => result.current.toggle());
    unmount();
    expect(api.cancel).toHaveBeenCalledOnce();
  });

  it('does not cancel when nothing is being heard', () => {
    const { api } = fakeApi();
    const { unmount } = renderHook(() => useDictationState(() => undefined, api));
    unmount();
    expect(api.cancel).not.toHaveBeenCalled();
  });

  it('ignores a partial that arrives after the result', async () => {
    const { api, say, finish } = fakeApi();
    const heard: [string, boolean][] = [];
    const { result } = renderHook(() => useDictationState((t, f) => heard.push([t, f]), api));
    act(() => result.current.toggle());
    await act(async () => finish('80 for 8'));
    act(() => say('80 for'));
    expect(heard).toEqual([['80 for 8', true]]);
  });
});
