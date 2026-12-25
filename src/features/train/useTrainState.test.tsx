import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, cleanup, renderHook, waitFor } from '@testing-library/react';
import type * as React from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import exercises from '../../../exercises.json';
import { createFsStore, StaleLogError, type WritableStore } from '../../../lib/store/fs-store';
import { memoryFs } from '../../../lib/store/memory-fs';
import type { ExerciseNames } from '../../../lib/types';
import { DataProvider } from '../../data/hooks';
import { sampleFiles } from '../../data/sample';
import { storeSource } from '../../data/source';
import { useTrainState } from './useTrainState';
import { useTrainProgressStore } from '../../shared/storage/useTrainProgressStore';

// The sample's 12-11 is the day in progress only until it is over (#762), so the clock is pinned to it.
const clock = vi.hoisted(() => ({ today: '2026-12-11' }));
vi.mock('../../../lib/dates', async importOriginal => ({
  ...(await importOriginal<object>()),
  todayIso: () => clock.today,
}));

let store: WritableStore;

afterEach(() => {
  cleanup();
  localStorage.clear();
  clock.today = '2026-12-11';
  useTrainProgressStore.setState({ days: {} });
});
beforeEach(() => {
  store = createFsStore(memoryFs({ ...sampleFiles }), exercises as ExerciseNames);
});

function setup(day?: string) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const wrapper = ({ children }: { children: React.ReactNode }) => (
    <QueryClientProvider client={client}>
      <DataProvider source={storeSource(store)}>{children}</DataProvider>
    </QueryClientProvider>
  );
  return { ...renderHook(() => useTrainState(store, day), { wrapper }), client };
}

/** What a store write does in the app: the day is read again, so the hold ends. */
const reread = async (r: ReturnType<typeof setup>) => {
  await act(async () => void (await r.client.invalidateQueries()));
  await waitFor(() => expect(r.result.current.hold).toBe(false));
};

const ready = async (r: ReturnType<typeof setup>) => {
  await waitFor(() => expect(r.result.current.row).toBeDefined());
  return r;
};

describe('useTrainState, a half-finished earlier day (#762)', () => {
  it('does not open on it, so no set is saved on its old date', async () => {
    const day = 'athletes/sam/log/2026-12-11.md';
    const files = { ...sampleFiles };
    files[day] += '\n## Actual\n- Underhand Lat Pulldown: 62.5 x 8\n';
    store = createFsStore(memoryFs(files), exercises as ExerciseNames);
    clock.today = '2026-12-15';
    const spy = vi.spyOn(store, 'appendSet');
    {
      const { result } = setup();
      await waitFor(() => expect(result.current.loading).toBe(false));
      expect(result.current.date).not.toBe('2026-12-11');
      await act(async () => void (await result.current.save('62.5', '8')));
      expect(spy.mock.calls.map(c => c[1])).not.toContain('2026-12-11');
    }
  });
});

describe('useTrainState', () => {
  it('opens the active day on its first unfinished exercise', async () => {
    const { result } = await ready(setup());
    expect(result.current.date).not.toBeNull();
    expect(result.current.setIndex).toBe(result.current.row?.did?.length ?? 0);
  });

  it('logs the next set through the store, starts the rest timer and offers undo', async () => {
    const spy = vi.spyOn(store, 'appendSet');
    const { result } = await ready(setup());
    const row = result.current.row!;
    let ok = false;
    await act(async () => {
      ok = await result.current.save('50', '8');
    });
    expect(ok).toBe(true);
    expect(spy).toHaveBeenCalledWith(expect.any(String), result.current.date, row.id, '50', '8');
    expect(result.current.lastLogged).toMatchObject({ exercise: row.id, load: '50', reps: '8' });
    expect(result.current.rest.seconds).toBe(0);
  });

  it('undo removes the set it logged and stops the timer', async () => {
    const spy = vi.spyOn(store, 'updateSet');
    const { result } = await ready(setup());
    await act(async () => void (await result.current.save('50', '8')));
    const at = result.current.lastLogged!.index;
    await act(async () => void (await result.current.undo()));
    expect(spy).toHaveBeenCalledWith(expect.any(String), result.current.date, expect.any(String), at, null, {
      load: '50',
      reps: '8',
    });
    expect(result.current.lastLogged).toBeNull();
    expect(result.current.rest.seconds).toBeNull();
  });

  it('ignores a second tap while a save runs', async () => {
    const spy = vi.spyOn(store, 'appendSet');
    const { result } = await ready(setup());
    await act(async () => {
      const first = result.current.save('50', '8');
      const second = result.current.save('50', '8');
      expect(await second).toBe(false);
      await first;
    });
    expect(spy).toHaveBeenCalledTimes(1);
  });

  it('edits a logged set with the set as shown, and deletes it', async () => {
    const spy = vi.spyOn(store, 'updateSet');
    const h = await ready(setup());
    const { result } = h;
    await act(async () => void (await result.current.save('50', '8')));
    await reread(h);
    act(() => result.current.startEdit(0));
    expect(result.current.editing).toBe(0);
    await act(async () => void (await result.current.save('55', '9')));
    expect(spy).toHaveBeenCalledWith(
      expect.any(String),
      result.current.date,
      expect.any(String),
      0,
      { load: '55', reps: '9' },
      { load: '50', reps: '8' },
    );
    await reread(h);
    act(() => result.current.startEdit(0));
    await act(async () => void (await result.current.remove()));
    expect(spy).toHaveBeenLastCalledWith(expect.any(String), result.current.date, expect.any(String), 0, null, {
      load: '55',
      reps: '9',
    });
  });

  it('keeps the error and refetches when the log changed elsewhere', async () => {
    vi.spyOn(store, 'appendSet').mockRejectedValue(new StaleLogError('p', 'changed'));
    const { result } = await ready(setup());
    await act(async () => void (await result.current.save('50', '8')));
    expect(result.current.saveError).toContain('changed');
    expect(result.current.rest.seconds).toBeNull();
  });

  it('marks an exercise done by hand, remembers it, and stops the timer', async () => {
    const { result } = await ready(setup());
    const row = result.current.row!;
    act(() => result.current.markDone());
    expect(result.current.isManualDone(row)).toBe(true);
    expect(result.current.rest.seconds).toBeNull();
    expect(
      JSON.parse(localStorage.getItem('tallylift.trainProgress')!).state.days[result.current.date!].done,
    ).toContain(row.id);
    act(() => result.current.reopen());
    expect(result.current.isManualDone(row)).toBe(false);
  });
});
