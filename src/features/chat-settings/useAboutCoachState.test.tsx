import { act, renderHook } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';
import { toCoachState, useCoachStore } from '../../shared/coach';
import { useAboutCoachState } from './useAboutCoachState';

beforeEach(() => {
  localStorage.clear();
  useCoachStore.setState({ ...toCoachState(null), keyStatus: 'ready', returnTo: null });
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

  it('does not offer Get started while the key is being read or could not be', () => {
    useCoachStore.setState({ keyStatus: 'loading' });
    const { result } = renderHook(() => useAboutCoachState());
    expect(result.current.showGetStarted).toBe(false);
    act(() => void useCoachStore.setState({ keyStatus: 'error' }));
    expect(result.current.showGetStarted).toBe(false);
  });
});
