import { describe, expect, it } from 'vitest';
import { numbersIn, typedNumbers, untypedNumbers } from './provenance.ts';

describe('typedNumbers', () => {
  it.each([
    ['80x8', [80, 8]],
    ['80×8', [80, 8]],
    ['80 for 8', [80, 8]],
    ['80kg 8 reps', [80, 8]],
    ['62.5 x 5', [62.5, 5]],
    ['8,8,7', [8, 8, 7]],
  ])('reads %s', (text, numbers) => expect(typedNumbers(text)).toEqual(numbers));

  it('reads a comma both as a decimal and as a list', () => {
    expect(typedNumbers('62,5')).toEqual([62.5, 62, 5]);
  });

  it('finds nothing in words', () => expect(typedNumbers('eighty for eight')).toEqual([]));
});

describe('untypedNumbers', () => {
  it.each([
    ['62,5 for 5', [62.5, 5]],
    ['62.5 for 5', [62.5, 5]],
    ['80x8', [80, 8]],
    ['80 for 8', [80, 8]],
    ['bench 100 x 5, 5, 4', [100, 5, 4]],
  ])('accepts %s', (text, values) => expect(untypedNumbers(values, text)).toEqual([]));

  it('returns the numbers the person never typed', () => {
    expect(untypedNumbers([82.5, 8], '80 for 8')).toEqual([82.5]);
    expect(untypedNumbers([62.5], '62 for 5')).toEqual([62.5]);
  });

  it('matches 100 typed as 100.0 and ignores a sign', () => {
    expect(untypedNumbers([100, -2], '100.0, waist down 2')).toEqual([]);
  });
});

describe('numbersIn', () => {
  it('collects numbers at any depth and skips strings', () => {
    expect(numbersIn({ exercise: 'Bench 2', load: 80, sets: [{ reps: 8 }, { reps: 7 }], date: '2026-12-12' })).toEqual([
      80, 8, 7,
    ]);
  });
});
