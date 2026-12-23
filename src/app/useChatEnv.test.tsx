import { QueryClientProvider } from '@tanstack/react-query';
import { act, cleanup, renderHook, waitFor } from '@testing-library/react';
import type * as React from 'react';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { setSettings } from '../shared/settings';
import { BROWSER_DIR } from './dataFolder';
import { createQueryClient } from './queryClient';
import { StoreProvider } from './StoreProvider';
import { useChatEnv } from './useChatEnv';
import { useStoreContext } from './storeContext';
import { useDataFolderStore } from '../shared/storage/useDataFolderStore';

const wrapper = ({ children }: { children: React.ReactNode }) => (
  <QueryClientProvider client={createQueryClient()}>
    <StoreProvider>{children}</StoreProvider>
  </QueryClientProvider>
);

beforeEach(() => {
  localStorage.clear();
  useDataFolderStore.setState({ dir: BROWSER_DIR, demoFiles: null });
  setSettings({ units: 'metric' });
});
afterEach(cleanup);

describe('useChatEnv', () => {
  it('is null while no data folder is open', () => {
    localStorage.clear();
    const { result } = renderHook(() => useChatEnv(), { wrapper });
    expect(result.current).toBeNull();
  });

  it('gives the open folder, its athlete, the units and the day once the athlete is known', async () => {
    const { result } = renderHook(() => useChatEnv(), { wrapper });
    await waitFor(() => expect(result.current).not.toBeNull());
    expect(result.current!.context()).toMatchObject({ athlete: 'sam', units: 'metric' });
    expect(result.current!.context().today).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  });

  it('reads the units at each call, so a change in Settings reaches the next message', async () => {
    const { result } = renderHook(() => useChatEnv(), { wrapper });
    await waitFor(() => expect(result.current).not.toBeNull());
    act(() => setSettings({ units: 'imperial' }));
    expect(result.current!.context().units).toBe('imperial');
  });

  it('is a new conversation for another data folder', async () => {
    const { result } = renderHook(() => ({ env: useChatEnv(), setDir: useStoreContext(s => s.setDir) }), { wrapper });
    await waitFor(() => expect(result.current.env).not.toBeNull());
    const before = result.current.env!.writes;
    act(() => result.current.setDir(null));
    expect(result.current.env).toBeNull();
    act(() => result.current.setDir(BROWSER_DIR));
    await waitFor(() => expect(result.current.env).not.toBeNull());
    expect(result.current.env!.writes).not.toBe(before);
  });
});
