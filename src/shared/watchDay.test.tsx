import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { DAY_CHECK_MS, dayKey, watchDay } from './watchDay';

let date = '2026-12-11';
beforeEach(() => {
  vi.useFakeTimers();
  date = '2026-12-11';
});
afterEach(() => vi.useRealTimers());

describe('watchDay', () => {
  it('reports the new date once, on the timer, after midnight', () => {
    const onNewDay = vi.fn();
    const stop = watchDay(onNewDay, () => date);
    vi.advanceTimersByTime(DAY_CHECK_MS);
    expect(onNewDay).not.toHaveBeenCalled();
    date = '2026-12-12';
    vi.advanceTimersByTime(DAY_CHECK_MS * 3);
    expect(onNewDay).toHaveBeenCalledTimes(1);
    expect(onNewDay).toHaveBeenCalledTimes(1);
    stop();
  });

  it('checks when the window gets focus and when the page becomes visible', () => {
    const onNewDay = vi.fn();
    const stop = watchDay(onNewDay, () => date);
    date = '2026-12-12';
    window.dispatchEvent(new Event('focus'));
    expect(onNewDay).toHaveBeenCalledTimes(1);
    date = '2026-12-13';
    document.dispatchEvent(new Event('visibilitychange'));
    expect(onNewDay).toHaveBeenCalledTimes(2);
    stop();
  });

  it('stops watching', () => {
    const onNewDay = vi.fn();
    watchDay(onNewDay, () => date)();
    date = '2026-12-12';
    vi.advanceTimersByTime(DAY_CHECK_MS);
    window.dispatchEvent(new Event('focus'));
    expect(onNewDay).not.toHaveBeenCalled();
  });
});

describe('dayKey', () => {
  afterEach(() => vi.useRealTimers());

  it('changes at midnight and again when the grace hour passes', () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    const at = (h: number, m = 0) => (vi.setSystemTime(new Date(2026, 11, 12, h, m)), dayKey());
    const before = at(23, 59);
    expect(at(0, 1)).not.toBe(before);
    const night = at(4, 59);
    expect(at(0, 1)).toBe(night);
    expect(at(5, 0)).not.toBe(night);
  });
});
