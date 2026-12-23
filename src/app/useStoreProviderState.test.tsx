// The data folder's state hook against the browser demo's sample data, in memory (no mocks): what a write, a window
// focus and a change of folder do to the queries.
import { QueryClientProvider, type QueryClient } from '@tanstack/react-query';
import { act, cleanup, renderHook } from '@testing-library/react';
import type * as React from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { dataKeys } from '../data/hooks';
import { sampleFiles } from '../data/sample';
import { BROWSER_DIR, DATA_DIR_KEY } from './dataFolder';
import { createQueryClient } from './queryClient';
import { useStoreProviderState } from './useStoreProviderState';
import { useDataFolderStore } from '../shared/storage/useDataFolderStore';

let client: QueryClient;
const wrapper = ({ children }: { children: React.ReactNode }) => (
  <QueryClientProvider client={client}>{children}</QueryClientProvider>
);

beforeEach(() => {
  localStorage.clear();
  useDataFolderStore.setState({ dir: BROWSER_DIR, demoFiles: null });
  client = createQueryClient();
});
afterEach(cleanup);

/** Put a result in the cache for each key, so we can see which ones a change marks stale. */
const seed = () => {
  client.setQueryData(dataKeys.index(), {});
  client.setQueryData(dataKeys.session('2026-12-11'), {});
  client.setQueryData(dataKeys.review('2026-W50'), {});
};
const stale = (key: readonly unknown[]) => client.getQueryState(key)?.isInvalidated;

describe('useStoreProviderState', () => {
  it('opens the saved folder and builds a store and a source over it', () => {
    const { result } = renderHook(() => useStoreProviderState(), { wrapper });
    expect(result.current.dir).toBe(BROWSER_DIR);
    expect(result.current.store).not.toBeNull();
    expect(result.current.source).not.toBeNull();
  });

  it('has no store while no folder is open', () => {
    useDataFolderStore.setState({ dir: null });
    const { result } = renderHook(() => useStoreProviderState(), { wrapper });
    expect(result.current.dir).toBeNull();
    expect(result.current.store).toBeNull();
    expect(result.current.source).toBeNull();
  });

  it('a write through the store marks the queries that read that file', async () => {
    const { result } = renderHook(() => useStoreProviderState(), { wrapper });
    seed();
    await act(() => result.current.store!.appendSet('sam', '2026-12-11', 'Cable Curl', '20', '10'));
    expect(stale(dataKeys.index())).toBe(true);
    expect(stale(dataKeys.session('2026-12-11'))).toBe(true);
    expect(stale(dataKeys.review('2026-W50'))).toBe(true);
  });

  it('a write to a file no query reads marks nothing', async () => {
    const { result } = renderHook(() => useStoreProviderState(), { wrapper });
    seed();
    await act(() => result.current.store!.updateProgram('sam', md => `${md}\n`));
    expect(stale(dataKeys.index())).toBe(false);
    expect(stale(dataKeys.session('2026-12-11'))).toBe(false);
  });

  it('the window regaining focus marks every query', () => {
    renderHook(() => useStoreProviderState(), { wrapper });
    seed();
    act(() => {
      window.dispatchEvent(new Event('focus'));
    });
    expect(stale(dataKeys.index())).toBe(true);
    expect(stale(dataKeys.session('2026-12-11'))).toBe(true);
    expect(stale(dataKeys.review('2026-W50'))).toBe(true);
  });

  it('a completed sync marks every query and bumps the revision legacy screens read', () => {
    const { result } = renderHook(() => useStoreProviderState(), { wrapper });
    seed();
    const before = result.current.revision;
    act(() => result.current.onPulled());
    expect(stale(dataKeys.index())).toBe(true);
    expect(stale(dataKeys.review('2026-W50'))).toBe(true);
    expect(result.current.revision).toBe(before + 1);
  });

  it('bump changes the revision', () => {
    const { result } = renderHook(() => useStoreProviderState(), { wrapper });
    act(() => result.current.bump());
    expect(result.current.revision).toBe(1);
  });

  it("opening another folder remembers it and drops the old folder's cache", () => {
    const { result } = renderHook(() => useStoreProviderState(), { wrapper });
    seed();
    act(() => result.current.setDir('/data/other'));
    expect(localStorage.getItem(DATA_DIR_KEY)).toBe('/data/other');
    expect(result.current.dir).toBe('/data/other');
    expect(client.getQueryState(dataKeys.index())).toBeUndefined();
  });

  it('changing folder forgets the path and the store', () => {
    const { result } = renderHook(() => useStoreProviderState(), { wrapper });
    act(() => result.current.changeFolder());
    expect(localStorage.getItem(DATA_DIR_KEY)).toBeNull();
    expect(result.current.dir).toBeNull();
    expect(result.current.store).toBeNull();
  });

  it('resetSampleData brings back a deleted sample day and removes what was added', async () => {
    const { result } = renderHook(() => useStoreProviderState(), { wrapper });
    const day = Object.keys(sampleFiles).find(path => /\/log\/.*\.md$/.test(path))!;
    const folder = day.split('/').slice(0, -1).join('/');
    const fs = result.current.fs!;
    await fs.remove(day);
    await fs.writeText(`${folder}/2030-01-01.md`, 'added');
    seed();
    await act(() => result.current.resetSampleData());
    expect(await fs.readText(day)).toBe(sampleFiles[day]);
    expect(await fs.exists(`${folder}/2030-01-01.md`)).toBe(false);
    expect(stale(dataKeys.index())).toBe(true);
    expect(result.current.revision).toBe(1);
  });

  it('resetSampleData says so when no folder is open', async () => {
    useDataFolderStore.setState({ dir: null });
    const { result } = renderHook(() => useStoreProviderState(), { wrapper });
    await expect(result.current.resetSampleData()).rejects.toThrow('no data folder is open');
  });

  it('stops listening for focus when it unmounts', () => {
    const { unmount } = renderHook(() => useStoreProviderState(), { wrapper });
    unmount();
    seed();
    window.dispatchEvent(new Event('focus'));
    expect(stale(dataKeys.index())).toBe(false);
  });

  it('exportData zips the folder and downloads it in the browser demo', async () => {
    URL.createObjectURL = vi.fn(() => 'blob:zip');
    URL.revokeObjectURL = vi.fn();
    const click = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => undefined);
    const { result } = renderHook(() => useStoreProviderState(), { wrapper });
    const saved = await act(() => result.current.exportData());
    expect(saved?.name).toMatch(/^tallylift-\d{4}-\d{2}-\d{2}\.zip$/);
    expect(click).toHaveBeenCalledOnce();
    click.mockRestore();
  });
});
