import { expect, it } from 'vitest';
import { formatMegabytes } from './formatMegabytes';

it('formats bytes as megabytes with one decimal', () => {
  expect(formatMegabytes(0)).toBe('0.0');
  expect(formatMegabytes(12_345_678)).toBe('12.3');
  expect(formatMegabytes(-5)).toBe('0.0');
});
