import { act, renderHook } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { setSettings } from '../../shared/settings';
import { stubMatchMedia } from '../../ui/ListDetail/stubMatchMedia';
import { useSplitsPageState } from './useSplitsPageState';

afterEach(() => vi.unstubAllGlobals());

describe('useSplitsPageState', () => {
  it('is not wide at 360 px, and is wide from 1024 px', () => {
    const win = stubMatchMedia(360);
    const { result } = renderHook(() => useSplitsPageState());
    expect(result.current.wide).toBe(false);
    act(() => win.setWidth(1024));
    expect(result.current.wide).toBe(true);
  });

  it('follows left-handed mode', () => {
    stubMatchMedia(360);
    setSettings({ leftHanded: true });
    const { result } = renderHook(() => useSplitsPageState());
    expect(result.current.mirrored).toBe(true);
    setSettings({ leftHanded: false });
  });
});
