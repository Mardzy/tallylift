// Export tells the zip writer when the open folder is the app's own, where the web view keeps its files too (#721).
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook } from '@testing-library/react';
import type * as React from 'react';
import { describe, expect, it, vi } from 'vitest';
import { useStoreProviderState } from './useStoreProviderState';

const zip = vi.hoisted(() => ({ exportZip: vi.fn().mockResolvedValue({ name: 'a.zip', bytes: [], skipped: [] }) }));
vi.mock('../../lib/export-zip', () => zip);
vi.mock('../data/save-export', () => ({ saveExportFile: vi.fn().mockResolvedValue(true) }));
vi.mock('../data/appDataDir', () => ({ isAppDataDir: (dir: string) => Promise.resolve(dir === '/app') }));
vi.mock('./dataFolder', () => ({ readDataDir: () => '/app', writeDataDir: vi.fn(), fsFor: () => ({}) }));

describe('exportData', () => {
  it.each([
    ['/app', true],
    ['/home/sam/training', false],
  ])('exports %s with appFolder %s', async (dir, appFolder) => {
    const client = new QueryClient();
    const wrapper = ({ children }: { children: React.ReactNode }) => (
      <QueryClientProvider client={client}>{children}</QueryClientProvider>
    );
    const { result } = renderHook(() => useStoreProviderState(), { wrapper });
    act(() => result.current.setDir(dir));
    await act(() => result.current.exportData());
    expect(zip.exportZip).toHaveBeenLastCalledWith(expect.anything(), expect.any(Date), { appFolder });
  });
});
