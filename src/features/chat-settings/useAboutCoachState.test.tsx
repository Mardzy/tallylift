import { act, renderHook } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';
import { toCoachState, useCoachStore } from '../../shared/coach';
import { useAboutCoachState } from './useAboutCoachState';

beforeEach(() => {
  localStorage.clear();
  useCoachStore.setState({ ...toCoachState(null), returnTo: null });
});

describe('useAboutCoachState', () => {
  it('offers Get started only while there is no key, and remembers About was read', () => {
    const { result } = renderHook(() => useAboutCoachState());
    expect(result.current.showGetStarted).toBe(true);
    act(() => result.current.getStarted());
    expect(useCoachStore.getState().aboutSeen).toBe(true);
    act(() => void useCoachStore.setState({ apiKey: 'sk-ant-one' }));
    expect(result.current.showGetStarted).toBe(false);
  });
});
