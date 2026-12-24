import { renderHook, waitFor } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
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
});
