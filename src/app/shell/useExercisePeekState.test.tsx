import { QueryClientProvider } from '@tanstack/react-query';
import { act, cleanup, renderHook } from '@testing-library/react';
import type * as React from 'react';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { useDataFolderStore } from '../../shared/storage/useDataFolderStore';
import { BROWSER_DIR } from '../dataFolder';
import { createQueryClient } from '../queryClient';
import { StoreProvider } from '../StoreProvider';
import { useExercisePeekState } from './useExercisePeekState';

const wrapper = ({ children }: { children: React.ReactNode }) => (
  <QueryClientProvider client={createQueryClient()}>
    <StoreProvider>{children}</StoreProvider>
  </QueryClientProvider>
);

beforeEach(() => {
  localStorage.clear();
  useDataFolderStore.setState({ dir: BROWSER_DIR, demoFiles: null });
});
afterEach(cleanup);

describe('useExercisePeekState', () => {
  it('shows the exercise it is asked to open, and closes', () => {
    const { result } = renderHook(() => useExercisePeekState(), { wrapper });
    expect(result.current.id).toBeNull();
    act(() => result.current.api.open('Cable Curl'));
    expect(result.current.id).toBe('Cable Curl');
    act(() => result.current.close());
    expect(result.current.id).toBeNull();
  });

  it('closes when the page moves to another address', async () => {
    const { result } = renderHook(() => useExercisePeekState(), { wrapper });
    act(() => result.current.api.open('Cable Curl'));
    await act(async () => {
      location.hash = `#/elsewhere-${Date.now()}`;
      await new Promise(done => setTimeout(done, 20));
    });
    expect(result.current.id).toBeNull();
  });
});
