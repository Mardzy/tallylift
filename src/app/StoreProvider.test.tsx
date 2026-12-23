import { QueryClientProvider } from '@tanstack/react-query';
import { cleanup, render, renderHook } from '@testing-library/react';
import type * as React from 'react';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { BROWSER_DIR } from './dataFolder';
import { createQueryClient } from './queryClient';
import { StoreProvider } from './StoreProvider';
import { useStore, useStoreContext } from './storeContext';
import { useDataFolderStore } from '../shared/storage/useDataFolderStore';

beforeEach(() => {
  localStorage.clear();
  useDataFolderStore.setState({ dir: BROWSER_DIR, demoFiles: null });
});
afterEach(cleanup);

const wrapper = ({ children }: { children: React.ReactNode }) => (
  <QueryClientProvider client={createQueryClient()}>
    <StoreProvider>{children}</StoreProvider>
  </QueryClientProvider>
);

describe('StoreProvider', () => {
  it('shares the data folder and its store with what is inside it', () => {
    const { result } = renderHook(() => ({ dir: useStoreContext(s => s.dir), store: useStore() }), { wrapper });
    expect(result.current.dir).toBe(BROWSER_DIR);
    expect(typeof result.current.store.readLogs).toBe('function');
  });

  it('throws from useStore while no folder is open', () => {
    useDataFolderStore.setState({ dir: null });
    expect(() => renderHook(() => useStore(), { wrapper })).toThrow('no data folder');
  });

  it('throws outside the provider', () => {
    expect(() => renderHook(() => useStoreContext(s => s.dir))).toThrow('wrap the app in <StoreProvider>');
  });

  it('renders its children', () => {
    const { container } = render(<p>inside</p>, { wrapper });
    expect(container.textContent).toBe('inside');
  });
});
