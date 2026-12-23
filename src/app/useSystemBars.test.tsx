import { act, cleanup, renderHook } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { setSettings } from '../shared/settings';
import { useSystemBars } from './useSystemBars';

afterEach(() => {
  cleanup();
  delete window.TallyLiftSystemBars;
  localStorage.clear();
});

describe('useSystemBars', () => {
  it('tells the Android shell the app theme on start and when it changes', () => {
    const setDark = vi.fn();
    window.TallyLiftSystemBars = { setDark };
    setSettings({ theme: 'light' });
    renderHook(() => useSystemBars());
    expect(setDark).toHaveBeenLastCalledWith(false);
    act(() => setSettings({ theme: 'dark' }));
    expect(setDark).toHaveBeenLastCalledWith(true);
  });

  it('does nothing without the Android shell', () => {
    setSettings({ theme: 'dark' });
    expect(() => renderHook(() => useSystemBars())).not.toThrow();
  });
});
