import { QueryClient } from '@tanstack/react-query';
import { act, renderHook, waitFor } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import exercises from '../../../exercises.json';
import { createFsStore } from '../../../lib/store/fs-store';
import { memoryFs } from '../../../lib/store/memory-fs';
import type { ExerciseNames } from '../../../lib/types';
import { invalidateForPath } from '../../data/hooks';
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

  it('reads again once a write to the program invalidates it', async () => {
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    const store = createFsStore(memoryFs({ ...sampleFiles }), exercises as ExerciseNames);
    const { result } = renderHook(() => useSplitInfoState(store), { wrapper: queryWrapper(client) });
    await waitFor(() => expect(result.current?.program?.status).not.toBe('paused'));
    await store.setSplitStatus('sam', 'paused');
    await act(() => invalidateForPath(client, 'athletes/sam/program.md'));
    await waitFor(() => expect(result.current?.program?.status).toBe('paused'));
  });
});
