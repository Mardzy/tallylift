import { describe, expect, it } from 'vitest';
import { toastActionMin, toastTopOffset } from './toastSizes';

describe('toastSizes', () => {
  it('keeps the toast action at least 48 px, as the old toast did', () => {
    expect(toastActionMin).toBe('48px');
  });

  it('drops the toast below the 64 px title bar (16 px default edge + offset)', () => {
    expect(16 + toastTopOffset).toBeGreaterThanOrEqual(64);
  });
});
