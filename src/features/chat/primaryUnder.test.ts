import { describe, expect, it } from 'vitest';
import { anyUnder, keyboardUp, overlaps } from './primaryUnder';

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

describe('keyboardUp', () => {
  it('is true when the visual viewport lost a keyboard-sized height', () => {
    expect(keyboardUp(740, 400)).toBe(true);
  });
  it('is false for the browser bars sliding away', () => {
    expect(keyboardUp(740, 700)).toBe(false);
  });
});
