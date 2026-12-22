import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { cleanup, renderHook, waitFor } from '@testing-library/react';
import type * as React from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { setFirstRun } from '../shared/onboarding';
import { BROWSER_DIR } from './dataFolder';
import { useSampleData } from './useSampleData';

const tauri = vi.hoisted(() => ({ isTauri: vi.fn(() => false), appDataDir: vi.fn(async () => '/app/data') }));
vi.mock('@tauri-apps/api/core', () => ({ isTauri: tauri.isTauri }));
vi.mock('@tauri-apps/api/path', () => ({ appDataDir: tauri.appDataDir }));

const wrapper = ({ children }: { children: React.ReactNode }) => (
  <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
    {children}
  </QueryClientProvider>
);

beforeEach(() => {
  tauri.isTauri.mockReturnValue(false);
  setFirstRun(null);
});
afterEach(cleanup);

describe('useSampleData', () => {
  it('is true for the browser demo started with the sample data', () => {
    const { result } = renderHook(() => useSampleData(BROWSER_DIR), { wrapper });
    expect(result.current).toBe(true);
  });

  it('is false once a first-run kind was chosen, or with no folder', () => {
    setFirstRun('wizard');
    expect(renderHook(() => useSampleData(BROWSER_DIR), { wrapper }).result.current).toBe(false);
    setFirstRun(null);
    expect(renderHook(() => useSampleData(null), { wrapper }).result.current).toBe(false);
  });

  it("on a device it is true for the app's own folder, once the device has told us where that is", async () => {
    tauri.isTauri.mockReturnValue(true);
    const { result } = renderHook(() => useSampleData('/app/data'), { wrapper });
    expect(result.current).toBe(false);
    await waitFor(() => expect(result.current).toBe(true));
  });

  it('on a device a picked folder is not the sample data', async () => {
    tauri.isTauri.mockReturnValue(true);
    const { result } = renderHook(() => useSampleData('/home/me/training'), { wrapper });
    await waitFor(() => expect(tauri.appDataDir).toHaveBeenCalled());
    expect(result.current).toBe(false);
  });
});
