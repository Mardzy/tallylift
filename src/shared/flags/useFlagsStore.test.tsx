import { act, renderHook } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

beforeEach(() => {
  localStorage.clear();
  vi.resetModules();
});

describe('useFlagsStore', () => {
  it('uses the default until the device turns a flag on', async () => {
    const { setFlag, useFlag } = await import('./useFlagsStore');
    const { result } = renderHook(() => useFlag('flagExample'));
    expect(result.current).toBe(false);
    act(() => setFlag('flagExample', true));
    expect(result.current).toBe(true);
    act(() => setFlag('flagExample', null));
    expect(result.current).toBe(false);
  });

  it('keeps overrides across a reload', async () => {
    const first = await import('./useFlagsStore');
    first.setFlag('flagExample', true);
    vi.resetModules();
    const { isFlagOn } = await import('./useFlagsStore');
    expect(isFlagOn('flagExample')).toBe(true);
  });

  it('drops overrides for flags that no longer exist', async () => {
    localStorage.setItem(
      'tallylift.flags',
      JSON.stringify({ state: { overrides: { gone: true, flagExample: 'yes' } }, version: 1 }),
    );
    const { useFlagsStore } = await import('./useFlagsStore');
    expect(useFlagsStore.getState().overrides).toEqual({});
  });
});
