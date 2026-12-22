import { describe, expect, it } from 'vitest';
import { parseNumber } from './parseNumber';

describe('parseNumber', () => {
  it.each([
    ['82.5', 82.5],
    ['82,5', 82.5],
    [' 82,5 ', 82.5],
    ['80', 80],
    ['-3,5', -3.5],
    [',5', 0.5],
    ['5.', 5],
    ['1 080', 1080],
  ])('reads %j as %d', (text, expected) => {
    expect(parseNumber(text)).toBe(expected);
  });

  it.each(['', '  ', 'abc', '8 2abc', '1e3', '1.2.3', '1,2,3', '1,000', '1.000', '--5', '82,5kg', 'NaN', 'Infinity'])(
    'gives null for %j',
    (text) => {
      expect(parseNumber(text)).toBeNull();
    },
  );

  it('converts lb to kg and in to cm through lib/units', () => {
    expect(parseNumber('175', { kind: 'weight', units: 'imperial' })).toBe(79.38);
    expect(parseNumber('175,0', { kind: 'weight', units: 'imperial' })).toBe(79.38);
    expect(parseNumber('70', { kind: 'height', units: 'imperial' })).toBe(177.8);
  });

  it('keeps metric numbers as typed', () => {
    expect(parseNumber('82,5', { kind: 'weight', units: 'metric' })).toBe(82.5);
    expect(parseNumber('180', { kind: 'height', units: 'metric' })).toBe(180);
  });

  it('is not converted without both a kind and units', () => {
    expect(parseNumber('175', { units: 'imperial' })).toBe(175);
    expect(parseNumber('175', { kind: 'weight' })).toBe(175);
  });
});
