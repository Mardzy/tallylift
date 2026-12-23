import { act, renderHook, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import exercises from '../../../exercises.json';
import { createFsStore, type WritableStore } from '../../../lib/store/fs-store';
import { memoryFs } from '../../../lib/store/memory-fs';
import type { ExerciseNames } from '../../../lib/types';
import { sampleFiles } from '../../data/sample';
import { useOnboardingStore } from '../../shared/onboarding';
import { useProfileCardState } from './useProfileCardState';
import { queryWrapper } from '../../../test/query-wrapper';

let store: WritableStore;
beforeEach(() => {
  store = createFsStore(memoryFs({ ...sampleFiles }), exercises as ExerciseNames);
  useOnboardingStore.setState({ firstRun: 'wizard', firstSetDone: true, profileCardOff: false });
});
afterEach(() => localStorage.clear());

describe('useProfileCardState', () => {
  it('shows after the first set while the profile is empty', async () => {
    const { result } = renderHook(() => useProfileCardState(store), { wrapper: queryWrapper() });
    await waitFor(() => expect(result.current.show).toBe(true));
  });

  it('stays hidden before the first set, for sample data and once dismissed', async () => {
    useOnboardingStore.setState({ firstSetDone: false });
    const { result, rerender } = renderHook(() => useProfileCardState(store), {
      wrapper: queryWrapper(),
    });
    await new Promise(r => setTimeout(r, 20));
    expect(result.current.show).toBe(false);
    act(() => {
      useOnboardingStore.setState({ firstSetDone: true, firstRun: null });
    });
    rerender();
    expect(result.current.show).toBe(false);
    act(() => {
      useOnboardingStore.setState({ firstRun: 'wizard' });
    });
    await waitFor(() => expect(result.current.show).toBe(true));
    act(() => {
      result.current.dismiss();
    });
    expect(result.current.show).toBe(false);
  });
});
