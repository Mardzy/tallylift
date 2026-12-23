import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, cleanup, renderHook, waitFor } from '@testing-library/react';
import type * as React from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { releasesBody } from '../../../lib/releases/fixtures';
import { useUpdateStore } from '../../shared/updates';
import { useUpdateCheck } from './useUpdateCheck';

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

const wrapper = ({ children }: { children: React.ReactNode }) => (
  <QueryClientProvider client={new QueryClient()}>{children}</QueryClientProvider>
);

describe('useUpdateCheck', () => {
  it('does nothing until check is called', () => {
    const fetchFn = vi.fn();
    vi.stubGlobal('fetch', fetchFn);
    const { result } = renderHook(() => useUpdateCheck(), { wrapper });
    expect(fetchFn).not.toHaveBeenCalled();
    expect(result.current).toMatchObject({ checking: false, result: null, error: null });
  });

  it('reports a newer release', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => new Response(JSON.stringify(releasesBody([{ tag: 'v99.0.0' }])))),
    );
    const { result } = renderHook(() => useUpdateCheck(), { wrapper });
    act(() => result.current.check());
    await waitFor(() => expect(result.current.result).toMatchObject({ status: 'available', version: '99.0.0' }));
    expect(result.current.error).toBeNull();
    expect(useUpdateStore.getState().available?.version).toBe('99.0.0'); // More shows it too
  });

  it('reports the failure code, then clears it on a good retry', async () => {
    const fetchFn = vi
      .fn()
      .mockRejectedValueOnce(new TypeError('offline'))
      .mockResolvedValueOnce(new Response(JSON.stringify([])));
    vi.stubGlobal('fetch', fetchFn);
    const { result } = renderHook(() => useUpdateCheck(), { wrapper });
    act(() => result.current.check());
    await waitFor(() => expect(result.current.error).toBe('offline'));
    act(() => result.current.check());
    await waitFor(() => expect(result.current.result?.status).toBe('current'));
    expect(result.current.error).toBeNull();
  });

  it('ignores check while a check is already running', async () => {
    let release: ((r: Response) => void) | undefined;
    const fetchFn = vi.fn(() => new Promise<Response>(resolve => (release = resolve)));
    vi.stubGlobal('fetch', fetchFn);
    const { result } = renderHook(() => useUpdateCheck(), { wrapper });
    act(() => result.current.check());
    await waitFor(() => expect(result.current.checking).toBe(true));
    act(() => result.current.check());
    act(() => result.current.check());
    expect(fetchFn).toHaveBeenCalledTimes(1);
    release?.(new Response(JSON.stringify([])));
    await waitFor(() => expect(result.current.result?.status).toBe('current'));
    expect(fetchFn).toHaveBeenCalledTimes(1);
  });
});
