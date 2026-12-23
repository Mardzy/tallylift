import { renderHook, waitFor } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import exercises from '../../../exercises.json';
import { createFsStore } from '../../../lib/store/fs-store';
import { memoryFs } from '../../../lib/store/memory-fs';
import type { ExerciseNames } from '../../../lib/types';
import { sampleFiles } from '../../data/sample';
import { useSplitInfoState } from './useSplitInfoState';
import { queryWrapper } from '../../../test/query-wrapper';

describe('useSplitInfoState', () => {
  it('reads the program and the logs', async () => {
    const store = createFsStore(memoryFs({ ...sampleFiles }), exercises as ExerciseNames);
    const { result } = renderHook(() => useSplitInfoState(store), { wrapper: queryWrapper() });
    expect(result.current).toBeNull();
    await waitFor(() => expect(result.current).not.toBeNull());
    expect(result.current?.program?.sessions.length).toBeGreaterThan(0);
    expect(Object.keys(result.current?.logs ?? {})).toContain('2026-12-11');
  });
});
