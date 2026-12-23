import { describe, expect, it, vi } from 'vitest';
import { syncSystemBars } from './systemBars';

describe('syncSystemBars', () => {
  it('passes the theme to the Android shell', () => {
    const setDark = vi.fn();
    syncSystemBars(true, { setDark });
    syncSystemBars(false, { setDark });
    expect(setDark.mock.calls).toEqual([[true], [false]]);
  });

  it('does nothing without the shell (browser, desktop)', () => {
    expect(() => syncSystemBars(true, undefined)).not.toThrow();
  });
});
