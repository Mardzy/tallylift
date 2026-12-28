import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, cleanup, renderHook, waitFor } from '@testing-library/react';
import type * as React from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { SetRejectedError } from '../../../lib/log-set';
import { createFsStore, type WritableStore } from '../../../lib/store/fs-store';
import { memoryFs } from '../../../lib/store/memory-fs';
import type { ExerciseNames } from '../../../lib/types';
import { setSettings } from '../../shared/settings';
import { useQuickAddState } from './useQuickAddState';

const toast = vi.hoisted(() => ({ showToast: vi.fn() }));
vi.mock('../../toast', () => toast);

const names: ExerciseNames = {
  Squat: { name: 'Squat', kit: '', side: '' },
  Bench: { name: 'Bench', kit: '', side: '' },
  Old: { name: 'Old', kit: '', side: '', archived: true },
};

let store: WritableStore;
beforeEach(() => {
  store = createFsStore(memoryFs({ '.coach.json': JSON.stringify({ default_athlete: 'paul' }) }), names);
  setSettings({ units: 'metric', leftHanded: false });
  toast.showToast.mockClear();
});
afterEach(cleanup);

function setup(back: string | null = null) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const wrapper = ({ children }: { children: React.ReactNode }) => (
    <QueryClientProvider client={client}>{children}</QueryClientProvider>
  );
  return { ...renderHook(() => useQuickAddState({ store, back }), { wrapper }), client };
}

const ready = (r: ReturnType<typeof setup>) => waitFor(() => expect(r.result.current.status).toBe('ready'));
const fill = (r: ReturnType<typeof setup>, load: string, reps: string) =>
  act(() => {
    r.result.current.setLoad(load);
    r.result.current.setReps(reps);
  });

describe('useQuickAddState', () => {
  it('offers the exercises that are not archived and starts on the first', async () => {
    const r = setup();
    expect(r.result.current.status).toBe('loading');
    await ready(r);
    expect(r.result.current.options.map(o => o.id)).toEqual(['Bench', 'Squat']);
    expect(r.result.current.exercise).toBe('Bench');
    expect(r.result.current.back).toBe('#/more');
  });

  it('keeps the form and what is typed when a later read fails', async () => {
    const r = setup();
    await ready(r);
    fill(r, '62.5', '8');
    vi.spyOn(store, 'readExerciseNames').mockRejectedValue(new Error('unreadable'));
    await act(() => r.client.invalidateQueries());
    await waitFor(() => expect(r.result.current.loadError).toBe('unreadable'));
    expect(r.result.current.status).toBe('ready');
    expect(r.result.current.load).toBe('62.5');
  });

  it('cannot save until the weight and reps are valid', async () => {
    const r = setup();
    await ready(r);
    expect(r.result.current.valid).toBe(false);
    fill(r, '62.5', '');
    expect(r.result.current.valid).toBe(false);
    fill(r, '62,5', '8');
    expect(r.result.current.valid).toBe(true);
    fill(r, 'BW+10', '8');
    expect(r.result.current.valid).toBe(true);
  });

  it('logs a set on a past day, tells the screen and says so', async () => {
    const r = setup('#/profile');
    await ready(r);
    act(() => {
      r.result.current.onDay(null, { value: '2026-12-01' });
      r.result.current.onExercise('Squat');
    });
    fill(r, '62,5', '8');
    await act(async () => r.result.current.onSave());
    const logs = await store.readLogs('paul');
    expect(logs['2026-12-01']?.actual).toEqual([{ exercise: 'Squat', sets: [{ load: '62.5', reps: '8' }] }]);
    expect(toast.showToast).toHaveBeenCalledWith('Saved Squat: 62.5 × 8 on 2026-12-01');
    expect(r.result.current.back).toBe('#/profile');
  });

  it('asks once before saving 99999 or 1000 reps, saves as typed on confirm and keeps the form on cancel (#755)', async () => {
    const r = setup();
    await ready(r);
    fill(r, '99999', '5');
    await act(async () => r.result.current.onSave());
    expect(r.result.current.unusual.asking).toBe(true);
    expect(await store.readLogs('paul')).toEqual({});
    act(() => r.result.current.unusual.cancel());
    expect(r.result.current.unusual.asking).toBe(false);
    expect([r.result.current.load, r.result.current.reps]).toEqual(['99999', '5']);
    expect(await store.readLogs('paul')).toEqual({});
    await act(async () => r.result.current.onSave());
    await act(async () => r.result.current.unusual.confirm());
    const sets = (await store.readLogs('paul'))[r.result.current.day]?.actual[0]?.sets;
    expect(sets).toEqual([{ load: '99999', reps: '5' }]);
    await waitFor(() => expect(r.result.current.cooling).toBe(false));
    fill(r, '60', '1000');
    await act(async () => r.result.current.onSave());
    expect(r.result.current.unusual.kind).toBe('reps');
    await act(async () => r.result.current.unusual.confirm());
    expect((await store.readLogs('paul'))[r.result.current.day]?.actual[0]?.sets).toHaveLength(2);
  });

  it('does not ask for an ordinary set, and treats 1000 kg and 100 reps as ordinary (#755)', async () => {
    const r = setup();
    await ready(r);
    fill(r, '1000', '100');
    await act(async () => r.result.current.onSave());
    expect(r.result.current.unusual.asking).toBe(false);
    expect((await store.readLogs('paul'))[r.result.current.day]?.actual[0]?.sets).toHaveLength(1);
  });

  it('logs one set for a double tap', async () => {
    const r = setup();
    await ready(r);
    fill(r, '20', '9');
    await act(async () => {
      r.result.current.onSave();
      r.result.current.onSave();
    });
    const sets = (await store.readLogs('paul'))[r.result.current.day]?.actual[0]?.sets;
    expect(sets).toHaveLength(1);
  });

  it('says a failed save in plain words, not the raw error', async () => {
    const r = setup();
    await ready(r);
    fill(r, '20', '9');
    vi.spyOn(store, 'appendSet').mockRejectedValueOnce(new Error('disk full'));
    act(() => r.result.current.onDay(null, { value: '2026-12-01' }));
    await act(async () => r.result.current.onSave());
    expect(r.result.current.error).toBe("Couldn't save that set. Try again.");
  });

  it('words a refused set by its code (#753)', async () => {
    const r = setup();
    await ready(r);
    fill(r, '20', '9');
    vi.spyOn(store, 'appendSet').mockRejectedValueOnce(
      new SetRejectedError('reps', 'not a set: reps must be a whole number from 1'),
    );
    await act(async () => r.result.current.onSave());
    expect(r.result.current.error).toBe('Reps must be 1 or more');
  });

  it('clears the failed-save message when the weight, reps, day or exercise changes (#753)', async () => {
    const r = setup();
    await ready(r);
    fill(r, '20', '9');
    const append = vi.spyOn(store, 'appendSet');
    for (const change of [
      () => r.result.current.setReps('8'),
      () => r.result.current.setLoad('25'),
      () => r.result.current.onDay(null, { value: '2026-11-30' }),
      () => r.result.current.onExercise('Bench'),
    ]) {
      append.mockRejectedValueOnce(new Error('disk full'));
      await act(async () => r.result.current.onSave());
      expect(r.result.current.error).toBe("Couldn't save that set. Try again.");
      act(change);
      expect(r.result.current.error).toBeNull();
    }
  });

  it('never sends 0 reps to the store: it says reps must be 1 or more instead (#753)', async () => {
    const r = setup();
    await ready(r);
    fill(r, '60', '0');
    expect(r.result.current.valid).toBe(false);
    expect(r.result.current.showZeroReps).toBe(true);
    expect(r.result.current.showHint).toBe(false);
    act(() => r.result.current.setReps('7'));
    expect(r.result.current.valid).toBe(true);
    expect(r.result.current.showZeroReps).toBe(false);
  });
});

describe('useQuickAddState, more', () => {
  it('does not accept a day after today', async () => {
    const r = setup();
    await ready(r);
    fill(r, '20', '9');
    expect(r.result.current.valid).toBe(true);
    act(() => r.result.current.onDay(null, { value: '2999-01-01' }));
    expect(r.result.current.valid).toBe(false);
  });

  it('says why Save is off for a future day or an unknown exercise (#754)', async () => {
    const r = setup();
    await ready(r);
    fill(r, '20', '9');
    expect(r.result.current.dayError).toBeUndefined();
    expect(r.result.current.exerciseError).toBeUndefined();
    act(() => r.result.current.onDay(null, { value: '2999-01-01' }));
    expect(r.result.current.dayError).toBe("The date can't be in the future");
    act(() => r.result.current.onDay(null, { value: '2026-01-01' }));
    expect(r.result.current.dayError).toBeUndefined();
    act(() => r.result.current.onExercise('Nope'));
    expect(r.result.current.valid).toBe(false);
    expect(r.result.current.exerciseError).toBe('Choose an exercise');
  });

  it('keeps the weight and clears the reps after a save', async () => {
    const r = setup();
    await ready(r);
    fill(r, '20', '9');
    await act(async () => r.result.current.onSave());
    expect(r.result.current.load).toBe('20');
    expect(r.result.current.reps).toBe('');
    expect(r.result.current.showHint).toBe(false);
  });

  it('shows the hint only once something invalid is typed', async () => {
    const r = setup();
    await ready(r);
    expect(r.result.current.showHint).toBe(false);
    fill(r, '20', 'x');
    expect(r.result.current.showHint).toBe(true);
    fill(r, '20', '9');
    expect(r.result.current.showHint).toBe(false);
  });

  it('does not show the hint for a good weight with the reps still empty', async () => {
    const r = setup();
    await ready(r);
    fill(r, '20', '');
    expect(r.result.current.showHint).toBe(false);
    fill(r, '', '8');
    expect(r.result.current.showHint).toBe(false);
    fill(r, 'abc', '8');
    expect(r.result.current.showHint).toBe(true);
  });

  it('stores pounds as kilograms', async () => {
    setSettings({ units: 'imperial', leftHanded: false });
    const r = setup();
    await ready(r);
    fill(r, '135', '5');
    await act(async () => r.result.current.onSave());
    const sets = (await store.readLogs('paul'))[r.result.current.day]?.actual[0]?.sets;
    expect(sets).toEqual([{ load: '61.23', reps: '5' }]);
    expect(toast.showToast).toHaveBeenCalledWith(expect.stringContaining('135 × 5'));
  });
});

describe('useQuickAddState past midnight (#822)', () => {
  it('saves onto the new day when the window was left open', async () => {
    vi.useFakeTimers({ toFake: ['Date', 'setInterval', 'clearInterval'] });
    vi.setSystemTime(new Date(2026, 11, 11, 23, 59, 30));
    try {
      const r = setup();
      await vi.waitFor(() => expect(r.result.current.status).toBe('ready'));
      expect(r.result.current.day).toBe('2026-12-11');
      act(() => {
        vi.advanceTimersByTime(90_000);
      });
      expect(r.result.current.day).toBe('2026-12-12');
    } finally {
      vi.useRealTimers();
    }
  });
});
