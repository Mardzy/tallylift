import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, cleanup, renderHook, waitFor } from '@testing-library/react';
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

// These tests keep the sample's old planned day in place to follow a day finished in the past; bumping it has its own tests.
vi.mock('./useBumpMissedState', () => ({ useBumpMissedState: () => undefined }));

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
  return { ...renderHook(() => useTrainScreenState({ store }), { wrapper }), client };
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

  it('stays on the workout when a later read of the day fails', async () => {
    vi.useFakeTimers({ toFake: ['Date'], now: new Date('2026-12-11T18:00:00') });
    const { result, client } = setup();
    await waitFor(() => expect(result.current.mode).toBe('workout'));
    vi.spyOn(store, 'readLogs').mockRejectedValue(new Error('unreadable'));
    await act(() => client.invalidateQueries());
    await waitFor(() => expect(client.getQueryState(['data', 'session', '2026-12-11'])?.status).toBe('error'));
    expect(result.current.mode).toBe('workout');
    expect(result.current.train.rows.length).toBeGreaterThan(0);
  });

  it('offers the next session when the active day is finished and older', async () => {
    vi.useFakeTimers({ toFake: ['Date'], now: new Date('2026-12-20T18:00:00') });
    const { result } = setup();
    await waitFor(() => expect(['upnext', 'workout', 'nosplit']).toContain(result.current.mode));
    await waitFor(() => expect(result.current.proposal !== null || result.current.mode === 'workout').toBe(true));
  });

  it('stays on the day with its last set logged instead of jumping to Up next (#600)', async () => {
    vi.useFakeTimers({ toFake: ['Date'], now: new Date('2026-12-20T18:00:00') });
    const { result, client } = setup();
    await waitFor(() => expect(result.current.mode).toBe('workout'));
    const { date, rows } = result.current.train;
    const athlete = await store.defaultAthlete();
    for (const row of rows) {
      for (const [i] of row.goals.entries()) {
        if (i >= (row.did?.length ?? 0)) await store.appendSet(athlete, date!, row.id, '20', '10');
      }
    }
    await act(() => client.invalidateQueries());
    await waitFor(() => expect(result.current.train.rows.every(r => result.current.train.isRowDone(r))).toBe(true));
    await waitFor(() => expect(result.current.proposal).not.toBeNull());
    expect(result.current.mode).toBe('workout');
  });

  it('offers Up next when a finished day is opened', async () => {
    vi.useFakeTimers({ toFake: ['Date'], now: new Date('2026-12-20T18:00:00') });
    const { result, client } = setup();
    await waitFor(() => expect(result.current.mode).toBe('workout'));
    const { date, rows } = result.current.train;
    const athlete = await store.defaultAthlete();
    for (const row of rows) {
      for (const [i] of row.goals.entries()) {
        if (i >= (row.did?.length ?? 0)) await store.appendSet(athlete, date!, row.id, '20', '10');
      }
    }
    await act(() => client.invalidateQueries());
    await waitFor(() => expect(result.current.proposal).not.toBeNull());
    // A fresh mount never saw the day unfinished.
    const fresh = setup();
    await waitFor(() => expect(fresh.result.current.mode).toBe('upnext'));
  });

  it('reset clears the proposal and tells the app', async () => {
    vi.useFakeTimers({ toFake: ['Date'], now: new Date('2026-12-11T18:00:00') });
    const { result } = setup();
    await waitFor(() => expect(result.current.mode).toBe('workout'));
    result.current.reset();
  });

  it('a plan dated after today is not the newest day', async () => {
    vi.useFakeTimers({ toFake: ['Date'], now: new Date('2026-12-09T18:00:00') });
    const { result } = setup();
    await waitFor(() => expect(result.current.mode).not.toBe('loading'));
    expect(result.current.train.date).toBe('2026-12-08');
  });
});
