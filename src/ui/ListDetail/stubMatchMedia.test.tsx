import { afterEach, describe, expect, it, vi } from 'vitest';
import { stubMatchMedia } from './stubMatchMedia';

afterEach(() => vi.unstubAllGlobals());

describe('stubMatchMedia', () => {
  it('answers min-width and max-width from the width', () => {
    stubMatchMedia(800);
    expect(window.matchMedia('(min-width: 600px)').matches).toBe(true);
    expect(window.matchMedia('(min-width: 1024px)').matches).toBe(false);
    expect(window.matchMedia('(max-width: 900px)').matches).toBe(true);
  });

  it('tells listeners when the width changes', () => {
    const screen = stubMatchMedia(360);
    const list = window.matchMedia('(min-width: 1024px)');
    let calls = 0;
    list.addEventListener('change', () => calls++);
    screen.setWidth(1280);
    expect(calls).toBe(1);
    expect(list.matches).toBe(true);
  });
});
