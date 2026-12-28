import { act, renderHook, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import exercises from '../../../exercises.json';
import { createFsStore, type WritableStore } from '../../../lib/store/fs-store';
import { memoryFs } from '../../../lib/store/memory-fs';
import type { ExerciseNames, SessionRow } from '../../../lib/types';
import { sampleFiles } from '../../data/sample';
import { showToast } from '../../toast';
import { useExercisePickState } from './useExercisePickState';
import { queryWrapper } from '../../../test/query-wrapper';

vi.mock('../../toast', () => ({ showToast: vi.fn() }));

const curl = { id: 'Cable Curl', name: 'Cable Curl' } as SessionRow;
let store: WritableStore;
beforeEach(() => {
  store = createFsStore(memoryFs({ ...sampleFiles }), exercises as ExerciseNames);
  vi.mocked(showToast).mockClear();
});

function setup(date: string) {
  const onPicked = vi.fn();
  const r = renderHook(() => useExercisePickState({ store, date, rows: [curl], onPicked }), {
    wrapper: queryWrapper(),
  });
  return { ...r, onPicked };
}

async function pick(result: ReturnType<typeof setup>['result'], from: SessionRow | null) {
  act(() => (from ? result.current.swap(from) : result.current.add()));
  await waitFor(() => expect(result.current.options.length).toBeGreaterThan(0));
  act(() => result.current.onSelect('Barbell Back Squat'));
  await act(() => result.current.save());
}

describe('useExercisePickState', () => {
  it('leaves out what is already on the day', async () => {
    const { result } = setup('2026-12-11');
    act(() => result.current.add());
    await waitFor(() => expect(result.current.options.length).toBeGreaterThan(0));
    expect(result.current.options.map(o => o.id)).not.toContain('Cable Curl');
    expect(result.current.valid).toBe(false);
  });

  it('swaps on the day, opens the new exercise and says so', async () => {
    const { result, onPicked } = setup('2026-12-11');
    await pick(result, curl);
    expect(onPicked).toHaveBeenCalledWith('Barbell Back Squat');
    expect(result.current.open).toBe(false);
    expect(showToast).toHaveBeenCalledWith('Swapped Cable Curl for Barbell Back Squat');
    const plan = (await store.readLogs('sam'))['2026-12-11']!.plan.map(p => p.exercise);
    expect(plan).toEqual(['Underhand Lat Pulldown', 'Barbell Back Squat']);
  });

  it('keeps the sheet open and says why when the file refuses', async () => {
    const { result, onPicked } = setup('2026-12-30');
    await pick(result, null);
    expect(showToast).toHaveBeenCalledWith('This workout changed, so nothing was saved.');
    expect(result.current.open).toBe(true);
    expect(onPicked).not.toHaveBeenCalled();
  });

  it('says it was not saved when the write fails', async () => {
    const { result } = setup('2026-12-11');
    store.editPlanExercise = () => Promise.reject(new Error('disk full'));
    await pick(result, null);
    expect(showToast).toHaveBeenCalledWith(expect.stringMatching(/save that change/));
  });
});
