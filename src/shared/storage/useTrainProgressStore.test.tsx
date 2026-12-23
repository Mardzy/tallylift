// Train progress: per day, migrated from the old per-day keys, pruned after KEEP_DAYS.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(NOW);
  localStorage.clear();
  vi.resetModules();
});
afterEach(() => vi.useRealTimers());
const load = () => import('./useTrainProgressStore');
// A fixed late evening, local time: the prune window must follow local dates, not UTC.
const NOW = new Date(2026, 11, 23, 23, 30);
const ago = (n: number) => {
  const d = new Date(2026, 11, 23 - n);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};
const today = () => ago(0);
const daysAgo = ago;

describe('train progress store', () => {
  it('reads nothing for a day never saved', async () => {
    const { readDoneByHand, readOpenExercise } = await load();
    expect(readDoneByHand(today())).toEqual([]);
    expect(readOpenExercise(today())).toBeNull();
  });

  it('round-trips per day and saves under its own key', async () => {
    const { readDoneByHand, readOpenExercise, writeDoneByHand, writeOpenExercise } = await load();
    writeDoneByHand(today(), ['bench']);
    writeOpenExercise(today(), 'squat');
    expect(readDoneByHand(today())).toEqual(['bench']);
    expect(readOpenExercise(today())).toBe('squat');
    expect(readDoneByHand(daysAgo(1))).toEqual([]);
    const saved = JSON.parse(localStorage.getItem('tallylift.trainProgress')!) as { state: { days: object } };
    expect(saved.state.days).toEqual({ [today()]: { done: ['bench'], open: 'squat' } });
  });

  it('takes in the per-day keys saved before the store, then removes them', async () => {
    const day = daysAgo(2);
    localStorage.setItem(`tallylift.done.${day}`, '["bench"]');
    localStorage.setItem(`tallylift.ex.${day}`, '"squat"');
    const { readDoneByHand, readOpenExercise, writeOpenExercise } = await load();
    expect(readDoneByHand(day)).toEqual(['bench']);
    expect(readOpenExercise(day)).toBe('squat');
    writeOpenExercise(day, 'row');
    expect(localStorage.getItem(`tallylift.done.${day}`)).toBeNull();
    expect(localStorage.getItem(`tallylift.ex.${day}`)).toBeNull();
  });

  it('reads wrong-shaped and corrupt old values as nothing', async () => {
    const day = daysAgo(1);
    localStorage.setItem(`tallylift.done.${day}`, '{"a":1}');
    localStorage.setItem(`tallylift.ex.${day}`, '"unterminated');
    const { readDoneByHand, readOpenExercise } = await load();
    expect(readDoneByHand(day)).toEqual([]);
    expect(readOpenExercise(day)).toBeNull();
  });

  it('drops days older than 14 days when it loads, and keeps the 14th', async () => {
    localStorage.setItem(`tallylift.done.${daysAgo(15)}`, '["old"]');
    localStorage.setItem(`tallylift.done.${daysAgo(14)}`, '["edge"]');
    const { useTrainProgressStore } = await load();
    expect(Object.keys(useTrainProgressStore.getState().days)).toEqual([daysAgo(14)]);
  });

  it('prunes a saved store of the new shape too', async () => {
    localStorage.setItem(
      'tallylift.trainProgress',
      JSON.stringify({
        state: { days: { [daysAgo(30)]: { done: ['x'], open: null }, [today()]: { done: [], open: 'a' } } },
        version: 1,
      }),
    );
    const { useTrainProgressStore } = await load();
    expect(Object.keys(useTrainProgressStore.getState().days)).toEqual([today()]);
  });

  it('starts empty when the saved value is corrupt, and the next write replaces it', async () => {
    localStorage.setItem('tallylift.trainProgress', 'not json');
    const { readOpenExercise, writeOpenExercise } = await load();
    expect(readOpenExercise(today())).toBeNull();
    writeOpenExercise(today(), 'squat');
    expect(JSON.parse(localStorage.getItem('tallylift.trainProgress')!)).toMatchObject({ version: 1 });
  });

  it('takes in progress another tab saved', async () => {
    const { readOpenExercise } = await load();
    localStorage.setItem(
      'tallylift.trainProgress',
      JSON.stringify({ state: { days: { [today()]: { done: [], open: 'row' } } }, version: 1 }),
    );
    window.dispatchEvent(new StorageEvent('storage', { key: 'tallylift.trainProgress' }));
    await vi.waitFor(() => expect(readOpenExercise(today())).toBe('row'));
  });
});
