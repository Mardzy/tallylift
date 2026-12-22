import { act, cleanup, renderHook } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { setSettings } from '../../shared/settings';
import { useAboutState } from './useAboutState';

afterEach(() => {
  cleanup();
  setSettings({ leftHanded: false });
});

describe('useAboutState', () => {
  it('mirrors in left-handed mode', () => {
    const { result } = renderHook(() => useAboutState());
    expect(result.current.mirrored).toBe(false);
    act(() => setSettings({ leftHanded: true }));
    expect(result.current.mirrored).toBe(true);
  });
});
