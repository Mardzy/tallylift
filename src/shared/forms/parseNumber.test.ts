import { describe, expect, it } from 'vitest';
import { typedNumbers } from '../../../lib/agent/tools/provenance';
import { parseNumber } from './parseNumber';

describe('parseNumber', () => {
  it.each([
    ['82.5', 82.5],
    ['82,5', 82.5],
    [' 82,5 ', 82.5],
    ['80', 80],
    ['-3,5', -3.5],
    ['5.', 5],
    ['0.500', 0.5],
    ['-0.125', -0.125],
  ])('reads %j as %d', (text, expected) => {
    expect(parseNumber(text)).toBe(expected);
  });

  it.each([
    '',
    '  ',
    'abc',
    '8 2abc',
    '1e3',
    '1.2.3',
    '1,2,3',
    '80 8',
    '8 8',
    '1 080',
    '1 0 8 0',
    '1,000',
    '1.000',
    '1.125',
    '.5',
    ',5',
    '0,500',
    '12,345',
    '12.345',
    '1 000',
    '12 000',
    '1 234',
    ',500',
    '12345,678',
    '1.000.000',
    '1,000,000',
    '--5',
    '82,5kg',
    'NaN',
    'Infinity',
  ])('gives null for %j', text => {
    expect(parseNumber(text)).toBeNull();
  });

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

describe('parseNumber and the coach reader agree on what is ambiguous', () => {
  // The kit may be stricter than the coach, never looser: where it reads a number the coach reads the same one, and
  // where the coach calls the text ambiguous (no number) the kit does too.
  const inputs = [
    '82,5',
    '82.5',
    '80',
    '1,000',
    '0,500',
    ',500',
    '12345,678',
    '1.000',
    '80 8',
    '8 8',
    '.5',
    ',5',
    '1.125',
    '1 000',
    '12 000',
    '1 234',
    '12,345',
    '12.345',
    '0.500',
    '62,5 8',
    '5',
    '-3,5',
  ];
  it.each(inputs)('%j', text => {
    const kit = parseNumber(text);
    const coach = typedNumbers(text.replace(/^-/, ''));
    if (kit !== null) expect(coach).toEqual([Math.abs(kit)]);
    if (coach.length === 0) expect(kit).toBeNull();
  });
});
