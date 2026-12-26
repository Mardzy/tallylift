import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { DAY_CHECK_MS, watchDay } from './watchDay';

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
    expect(onNewDay).toHaveBeenCalledWith('2026-12-12');
    stop();
  });

  it('checks when the window gets focus and when the page becomes visible', () => {
    const onNewDay = vi.fn();
    const stop = watchDay(onNewDay, () => date);
    date = '2026-12-12';
    window.dispatchEvent(new Event('focus'));
    expect(onNewDay).toHaveBeenCalledWith('2026-12-12');
    date = '2026-12-13';
    document.dispatchEvent(new Event('visibilitychange'));
    expect(onNewDay).toHaveBeenLastCalledWith('2026-12-13');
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
