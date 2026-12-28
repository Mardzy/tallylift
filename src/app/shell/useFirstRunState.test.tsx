// What the welcome screen does in the browser (no Tauri): the demo's files, the data folder and where it goes next.
import { QueryClientProvider } from '@tanstack/react-query';
import { act, cleanup, renderHook } from '@testing-library/react';
import type * as React from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useOnboardingStore } from '../../shared/onboarding';
import { BROWSER_DIR, DATA_DIR_KEY, DEMO_KEY } from '../dataFolder';
import { createQueryClient } from '../queryClient';
import { StoreProvider } from '../StoreProvider';
import { useStoreContext } from '../storeContext';
import { useDataFolderStore } from '../../shared/storage/useDataFolderStore';
import { useFirstRunState } from './useFirstRunState';

const open = vi.hoisted(() => vi.fn());
const exists = vi.hoisted(() => vi.fn(async () => true));
vi.mock('../../data/tauri-fs', () => ({ tauriFs: () => ({ exists }) }));
vi.mock('@tauri-apps/plugin-dialog', () => ({ open }));

const wrapper = ({ children }: { children: React.ReactNode }) => (
  <QueryClientProvider client={createQueryClient()}>
    <StoreProvider>{children}</StoreProvider>
  </QueryClientProvider>
);

const setup = () => renderHook(() => ({ first: useFirstRunState(), dir: useStoreContext(s => s.dir) }), { wrapper });

beforeEach(() => {
  localStorage.clear();
  useDataFolderStore.setState({ dir: null, demoFiles: null });
  location.hash = '';
});
afterEach(cleanup);

describe('useFirstRunState', () => {
  it('cannot pick a folder in the browser', () => {
    expect(setup().result.current.first.canPickFolder).toBe(false);
  });

  it('asks for access to the picked folder and everything under it', async () => {
    open.mockResolvedValue('/home/me/coach');
    const { result } = setup();
    await act(() => result.current.first.onFolder());
    expect(open).toHaveBeenCalledWith(expect.objectContaining({ directory: true, recursive: true }));
    expect(result.current.dir).toBe('/home/me/coach');
  });

  it('refuses a picked folder with no .coach.json', async () => {
    open.mockResolvedValue('/home/me/coach/athletes/me');
    exists.mockResolvedValueOnce(false);
    const { result } = setup();
    await expect(act(() => result.current.first.onFolder())).rejects.toThrow("isn't a coach data folder");
    expect(result.current.dir).toBeNull();
  });

  it('opens the sample data on the browser demo, with no saved files', async () => {
    useDataFolderStore.setState({ demoFiles: {} });
    const { result } = setup();
    await act(() => result.current.first.onSample());
    expect(result.current.dir).toBe(BROWSER_DIR);
    expect(localStorage.getItem(DATA_DIR_KEY)).toBe(BROWSER_DIR);
    expect(localStorage.getItem(DEMO_KEY)).toBeNull();
    expect(useOnboardingStore.getState().firstRun).toBeNull();
  });

  it('saves the files of a started split and opens the builder', async () => {
    const { result } = setup();
    await act(() => result.current.first.onStart({ '.coach.json': '{}' }, 'wizard'));
    expect(result.current.dir).toBe(BROWSER_DIR);
    expect(JSON.parse(localStorage.getItem(DEMO_KEY) ?? '{}')).toEqual({ '.coach.json': '{}' });
    expect(location.hash).toBe('#/build');
    expect(useOnboardingStore.getState().firstRun).toBe('wizard');
  });

  it('starts empty without opening the builder', async () => {
    const { result } = setup();
    await act(() => result.current.first.onStart({ '.coach.json': '{}' }, 'empty'));
    expect(location.hash).toBe('');
    expect(useOnboardingStore.getState().firstRun).toBe('empty');
  });
});
