import { afterEach, describe, expect, it, vi } from 'vitest';
import { RESTORE_FRAMES, routeOf, scrollWhenReachable, startPosition } from './scrollMemory';

afterEach(() => {
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

describe('startPosition', () => {
  const positions = new Map([['exercises', 4942]]);

  it('returns to where the list was left through the Back link of the screen just left', () => {
    expect(startPosition(positions, 'exercises', { back: '#/exercises' })).toBe(4942);
  });

  it('starts at the top for any other link', () => {
    expect(startPosition(positions, 'exercises', { back: '#/more' })).toBe(0);
    expect(startPosition(positions, 'exercises', null)).toBe(0);
    expect(startPosition(positions, 'more', { back: '#/more' })).toBe(0);
  });

  it('starts at the top when the route was never scrolled', () => {
    expect(startPosition(new Map(), 'exercises', { back: '#/exercises' })).toBe(0);
  });
});

describe('routeOf', () => {
  it('names the route of a hash link', () => {
    expect(routeOf('#/exercises')).toBe('exercises');
    expect(routeOf(null)).toBeNull();
  });
});

describe('scrollWhenReachable', () => {
  it('keeps trying until the page is tall enough, then stops', () => {
    vi.useFakeTimers();
    let height = 0;
    vi.stubGlobal('scrollTo', (_x: number, y: number) => {
      Object.defineProperty(window, 'scrollY', { value: Math.min(y, height), configurable: true });
    });
    scrollWhenReachable(4942);
    expect(window.scrollY).toBe(0);
    height = 6000;
    vi.advanceTimersByTime(50);
    expect(window.scrollY).toBe(4942);
  });

  it('gives up after a limited number of frames, and can be cancelled', () => {
    vi.useFakeTimers();
    const scrollTo = vi.fn();
    vi.stubGlobal('scrollTo', scrollTo);
    Object.defineProperty(window, 'scrollY', { value: 0, configurable: true });
    scrollWhenReachable(100);
    vi.advanceTimersByTime(1000);
    expect(scrollTo.mock.calls.length).toBeLessThanOrEqual(RESTORE_FRAMES + 2);
    scrollTo.mockClear();
    const stop = scrollWhenReachable(100);
    stop();
    scrollTo.mockClear();
    vi.advanceTimersByTime(1000);
    expect(scrollTo).not.toHaveBeenCalled();
  });
});
