import { act, cleanup, renderHook } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { setSettings } from '../../shared/settings';
import { useSettingsSyncLinkState } from './useSettingsSyncLinkState';

afterEach(() => {
  cleanup();
  setSettings({ leftHanded: false });
});

describe('useSettingsSyncLinkState', () => {
  it('mirrors only in left-handed mode', () => {
    const { result } = renderHook(() => useSettingsSyncLinkState());
    expect(result.current.mirrored).toBe(false);
    act(() => setSettings({ leftHanded: true }));
    expect(result.current.mirrored).toBe(true);
  });
});
