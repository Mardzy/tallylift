import { QueryClientProvider } from '@tanstack/react-query';
import { cleanup, renderHook, waitFor } from '@testing-library/react';
import type * as React from 'react';
import { afterEach, describe, expect, it } from 'vitest';
import { useDataFolderStore } from '../../shared/storage/useDataFolderStore';
import { BROWSER_DIR } from '../dataFolder';
import { createQueryClient } from '../queryClient';
import { StoreProvider } from '../StoreProvider';
import { useFolderCheckState } from './useFolderCheckState';

const wrapper = ({ children }: { children: React.ReactNode }) => (
  <QueryClientProvider client={createQueryClient()}>
    <StoreProvider>{children}</StoreProvider>
  </QueryClientProvider>
);

afterEach(cleanup);

describe('useFolderCheckState', () => {
  it('reports why a folder cannot be opened', async () => {
    useDataFolderStore.setState({ dir: BROWSER_DIR, demoFiles: { '.coach.json': 'not json' } });
    const { result } = renderHook(useFolderCheckState, { wrapper });
    await waitFor(() => expect(result.current.problem).toContain("Couldn't read this data folder"));
  });
});
