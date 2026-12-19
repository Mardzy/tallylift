import { act, renderHook } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';
import { setFlag } from '../../shared/flags';
import { useFlagsScreenState } from './useFlagsScreenState';

beforeEach(() => {
  localStorage.clear();
  act(() => setFlag('flagExample', null));
});

describe('useFlagsScreenState', () => {
  it('toggles a flag and resets every override', () => {
    const { result } = renderHook(() => useFlagsScreenState());
    expect(result.current.anyOverride).toBe(false);
    act(() => result.current.toggle('flagExample', true));
    expect(result.current.anyOverride).toBe(true);
    expect(result.current.rows.find(row => row.name === 'flagExample')?.on).toBe(true);
    act(() => result.current.reset());
    expect(result.current.anyOverride).toBe(false);
  });
});
