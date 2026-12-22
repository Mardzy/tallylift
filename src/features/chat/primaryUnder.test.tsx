import { describe, expect, it } from 'vitest';
import { anyUnder, isTypingTarget, keyboardUp, keyboardUpAtMount, overlaps, trackTallest } from './primaryUnder';

const box = (left: number, top: number, right: number, bottom: number) => ({ left, top, right, bottom });

describe('overlaps', () => {
  it('is true when the boxes share area', () => {
    expect(overlaps(box(0, 0, 10, 10), box(5, 5, 15, 15))).toBe(true);
  });
  it('is false when they only touch or are apart', () => {
    expect(overlaps(box(0, 0, 10, 10), box(10, 0, 20, 10))).toBe(false);
    expect(overlaps(box(0, 0, 10, 10), box(0, 11, 10, 20))).toBe(false);
  });
});

describe('anyUnder', () => {
  it('finds a box that overlaps the button', () => {
    expect(anyUnder(box(0, 0, 10, 10), [box(20, 20, 30, 30), box(9, 9, 12, 12)])).toBe(true);
  });
  it('is false with none, and ignores boxes with no size (a hidden button)', () => {
    expect(anyUnder(box(0, 0, 10, 10), [])).toBe(false);
    expect(anyUnder(box(0, 0, 10, 10), [box(5, 5, 5, 5)])).toBe(false);
  });
});

describe('trackTallest', () => {
  it('keeps the tallest height at one width, and starts again at a new width', () => {
    const first = trackTallest(null, 360, 740);
    expect(first).toEqual({ tallest: 740, width: 360 });
    expect(trackTallest(first, 360, 400).tallest).toBe(740);
    expect(trackTallest(first, 360, 760).tallest).toBe(760);
    expect(trackTallest(first, 740, 360)).toEqual({ tallest: 360, width: 740 });
  });
});

describe('keyboardUp', () => {
  it('is true when the window lost a keyboard-sized height while typing', () => {
    expect(keyboardUp(740, 400, true)).toBe(true);
  });
  it('is false for the browser bars sliding away', () => {
    expect(keyboardUp(740, 700, true)).toBe(false);
  });
  it('is false when nothing takes typing, such as a window being resized', () => {
    expect(keyboardUp(740, 400, false)).toBe(false);
  });
});

describe('isTypingTarget', () => {
  it('is true for text inputs and text areas, false for buttons and checkboxes', () => {
    const input = (type: string) => Object.assign(document.createElement('input'), { type });
    expect(isTypingTarget(input('text'))).toBe(true);
    expect(isTypingTarget(input('number'))).toBe(true);
    expect(isTypingTarget(document.createElement('textarea'))).toBe(true);
    expect(isTypingTarget(input('checkbox'))).toBe(false);
    expect(isTypingTarget(document.createElement('button'))).toBe(false);
    expect(isTypingTarget(null)).toBe(false);
  });
});

describe('keyboardUpAtMount', () => {
  it('is up when a touch screen shows under 60% of its height with a field focused', () => {
    expect(keyboardUpAtMount(800, 380, true, true)).toBe(true);
  });

  it('is not up for the browser bars, with nothing to type in, or with a mouse', () => {
    expect(keyboardUpAtMount(800, 680, true, true)).toBe(false);
    expect(keyboardUpAtMount(800, 380, false, true)).toBe(false);
    expect(keyboardUpAtMount(800, 380, true, false)).toBe(false);
  });
});
