import { act, renderHook, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import exercises from '../../../exercises.json';
import { createFsStore } from '../../../lib/store/fs-store';
import { memoryFs } from '../../../lib/store/memory-fs';
import type { ExerciseNames } from '../../../lib/types';
import { queryWrapper } from '../../../test/query-wrapper';
import { sampleFiles } from '../../data/sample';
import { useDayPlanState } from './useDayPlanState';

vi.mock('../../toast', () => ({ showToast: vi.fn() }));

describe('useDayPlanState', () => {
  it('plans a day and follows a moved plan to its new one', async () => {
    const store = createFsStore(memoryFs({ ...sampleFiles }), exercises as ExerciseNames);
    const onMoved = vi.fn();
    const { result } = renderHook(() => useDayPlanState({ store, onMoved }), { wrapper: queryWrapper() });
    await waitFor(() => expect(result.current.add.sessions).toHaveLength(2));
    act(() => result.current.add.plan('2099-01-01', 'Push A'));
    await waitFor(async () => expect((await store.readLogs('sam'))['2099-01-01']?.session).toBe('Push A'));
    act(() => result.current.move.start({ date: '2099-01-01', session: 'Push A' }));
    act(() => result.current.move.changeDate('2099-02-01'));
    act(() => result.current.move.save());
    await waitFor(() => expect(onMoved).toHaveBeenCalledWith('2099-02-01'));
  });
});
