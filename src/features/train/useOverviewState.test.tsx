import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { cleanup, renderHook, waitFor } from '@testing-library/react';
import type * as React from 'react';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import exercises from '../../../exercises.json';
import { createFsStore, type WritableStore } from '../../../lib/store/fs-store';
import { memoryFs } from '../../../lib/store/memory-fs';
import type { ExerciseNames } from '../../../lib/types';
import { DataProvider } from '../../data/hooks';
import { sampleFiles } from '../../data/sample';
import { storeSource } from '../../data/source';
import { useSettingsStore } from '../../shared/settings';
import { useOverviewState } from './useOverviewState';
import { useTrainProgressStore } from '../../shared/storage/useTrainProgressStore';

let store: WritableStore;
beforeEach(() => {
  useSettingsStore.setState({ units: 'metric', leftHanded: false });
  store = createFsStore(memoryFs({ ...sampleFiles }), exercises as ExerciseNames);
});
afterEach(() => {
  cleanup();
  localStorage.clear();
  useTrainProgressStore.setState({ days: {} });
});

const wrapper = ({ children }: { children: React.ReactNode }) => (
  <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
    <DataProvider source={storeSource(store)} revision={0}>
      {children}
    </DataProvider>
  </QueryClientProvider>
);

describe('useOverviewState', () => {
  it('lists every exercise with its goals and whether it is done', async () => {
    const { result } = renderHook(() => useOverviewState(), { wrapper });
    await waitFor(() => expect(result.current.rows.length).toBe(2));
    expect(result.current.title).toBe('Pull A');
    expect(result.current.rows.map(r => r.row.name)).toEqual(['Underhand Lat Pulldown', 'Cable Curl']);
    expect(result.current.rows[0]?.goals).toBe('62.5 × 8+ · 50 × 10 · 50 × max');
    expect(result.current.rows.every(r => !r.done)).toBe(true);
  });

  it('shows the goals in pounds when that is the unit', async () => {
    useSettingsStore.setState({ units: 'imperial' });
    const { result } = renderHook(() => useOverviewState(), { wrapper });
    await waitFor(() => expect(result.current.rows.length).toBe(2));
    expect(result.current.rows[1]?.goals).not.toContain('20 ×');
  });
});
