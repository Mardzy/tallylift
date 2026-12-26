import { act, renderHook, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import exercises from '../../../exercises.json';
import { addDays, todayIso } from '../../../lib/dates';
import { createFsStore } from '../../../lib/store/fs-store';
import { memoryFs } from '../../../lib/store/memory-fs';
import type { ExerciseNames } from '../../../lib/types';
import { queryWrapper } from '../../../test/query-wrapper';
import { sampleFiles } from '../../data/sample';
import { useBumpMissedState } from './useBumpMissedState';

const plan = (date: string) =>
  `---\ndate: ${date}\nsession: Push A\nstatus: planned\n---\n\n## Plan\n- Bench press: 3x8 @ 60 kg\n`;
const path = (date: string) => `athletes/sam/log/${date}.md`;

afterEach(() => vi.useRealTimers());

describe('useBumpMissedState', () => {
  it('moves a plan whose day passed to today when Train opens', async () => {
    const today = todayIso();
    const missed = addDays(today, -40);
    const files = Object.fromEntries(Object.entries(sampleFiles).filter(([, text]) => !/status: planned/.test(text)));
    const fs = memoryFs({ ...files, [path(missed)]: plan(missed) });
    const store = createFsStore(fs, exercises as ExerciseNames);
    renderHook(() => useBumpMissedState(store), { wrapper: queryWrapper() });
    await waitFor(() => expect(fs.files[path(today)]).toContain('date: ' + today));
    expect(fs.files[path(missed)]).toBeUndefined();
  });

  it('writes nothing when no plan was missed', async () => {
    const files = Object.fromEntries(Object.entries(sampleFiles).filter(([, text]) => !/status: planned/.test(text)));
    const fs = memoryFs(files);
    const store = createFsStore(fs, exercises as ExerciseNames);
    renderHook(() => useBumpMissedState(store), { wrapper: queryWrapper() });
    await new Promise(r => setTimeout(r, 50));
    expect(fs.files).toEqual(files);
  });

  it("moves yesterday's unstarted plan when the date turns on an open window (#822)", async () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date(2026, 11, 11, 20, 0));
    const files = Object.fromEntries(Object.entries(sampleFiles).filter(([, text]) => !/status: planned/.test(text)));
    const fs = memoryFs({ ...files, [path('2026-12-11')]: plan('2026-12-11') });
    const store = createFsStore(fs, exercises as ExerciseNames);
    renderHook(() => useBumpMissedState(store), { wrapper: queryWrapper() });
    await new Promise(r => setTimeout(r, 50));
    expect(fs.files[path('2026-12-11')]).toBeDefined();
    vi.setSystemTime(new Date(2026, 11, 12, 10, 0));
    act(() => void window.dispatchEvent(new Event('focus')));
    await waitFor(() => expect(fs.files[path('2026-12-12')]).toContain('date: 2026-12-12'));
    expect(fs.files[path('2026-12-11')]).toBeUndefined();
  });
});
