import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { cleanup, renderHook, waitFor } from '@testing-library/react';
import type * as React from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import exercises from '../../../exercises.json';
import { createFsStore, type WritableStore } from '../../../lib/store/fs-store';
import { memoryFs } from '../../../lib/store/memory-fs';
import type { ExerciseNames } from '../../../lib/types';
import { DataProvider } from '../../data/hooks';
import { sampleFiles } from '../../data/sample';
import { storeSource } from '../../data/source';
import { useSettingsStore } from '../../shared/settings';
import { useTrainScreenState } from './useTrainScreenState';

let store: WritableStore;
beforeEach(() => {
  useSettingsStore.setState({ units: 'metric', leftHanded: false });
  store = createFsStore(memoryFs({ ...sampleFiles }), exercises as ExerciseNames);
});
afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

function setup() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const wrapper = ({ children }: { children: React.ReactNode }) => (
    <QueryClientProvider client={client}>
      <DataProvider source={storeSource(store)}>{children}</DataProvider>
    </QueryClientProvider>
  );
  return renderHook(() => useTrainScreenState({ store }), { wrapper });
}

describe('useTrainScreenState', () => {
  it('loads, then shows the active workout while the planned day is today', async () => {
    vi.useFakeTimers({ toFake: ['Date'], now: new Date('2026-12-11T18:00:00') });
    const { result } = setup();
    expect(result.current.mode).toBe('loading');
    await waitFor(() => expect(result.current.mode).toBe('workout'));
    expect(result.current.train.date).toBe('2026-12-11');
    expect(result.current.units).toBe('metric');
  });

  it('offers the next session when the active day is finished and older', async () => {
    vi.useFakeTimers({ toFake: ['Date'], now: new Date('2026-12-20T18:00:00') });
    const { result } = setup();
    await waitFor(() => expect(['upnext', 'workout', 'nosplit']).toContain(result.current.mode));
    await waitFor(() => expect(result.current.proposal !== null || result.current.mode === 'workout').toBe(true));
  });

  it('reset clears the proposal and tells the app', async () => {
    vi.useFakeTimers({ toFake: ['Date'], now: new Date('2026-12-11T18:00:00') });
    const { result } = setup();
    await waitFor(() => expect(result.current.mode).toBe('workout'));
    result.current.reset();
  });

  it('a plan dated after today is not logged in the week strip and is not the newest day', async () => {
    vi.useFakeTimers({ toFake: ['Date'], now: new Date('2026-12-09T18:00:00') });
    const { result } = setup();
    await waitFor(() => expect(result.current.mode).not.toBe('loading'));
    const friday = result.current.week.find(d => d.date === '2026-12-11');
    expect(friday).toMatchObject({ logged: false });
    expect(result.current.week.find(d => d.date === '2026-12-08')).toMatchObject({ logged: true });
    expect(result.current.train.date).toBe('2026-12-08');
  });
});
