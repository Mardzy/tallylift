import { act, cleanup, renderHook } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { setSettings } from '../../shared/settings';
import { useMoreState } from './useMoreState';

afterEach(() => {
  cleanup();
  setSettings({ leftHanded: false });
});

describe('useMoreState', () => {
  it('lists the groups, and mirrors only in left-handed mode', () => {
    const { result } = renderHook(() => useMoreState());
    expect(result.current.groups.map(g => g.id)).toEqual(['you', 'training', 'app']);
    expect(result.current.mirrored).toBe(false);
    act(() => setSettings({ leftHanded: true }));
    expect(result.current.mirrored).toBe(true);
  });
});
