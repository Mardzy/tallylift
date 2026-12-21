import { describe, expect, it } from 'vitest';
import { numbersIn, swappedRoles, typedNumbers, typedRoles, untypedNumbers } from './provenance.ts';

describe('typedNumbers', () => {
  it.each([
    ['80x8', [80, 8]],
    ['80×8', [80, 8]],
    ['80 for 8', [80, 8]],
    ['80kg 8 reps', [80, 8]],
    ['62.5 x 5', [62.5, 5]],
    ['8,8,7', [8, 8, 7]],
  ])('reads %s', (text, numbers) => expect(typedNumbers(text)).toEqual(numbers));

  it.each([
    ['62,5', [62.5]],
    ['62,5 for 5', [62.5, 5]],
    ['8,8', [8.8]],
    ['8, 8', [8, 8]],
  ])('reads one comma between digits as a decimal comma: %s', (text, numbers) =>
    expect(typedNumbers(text)).toEqual(numbers),
  );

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

  it.each([
    [[62], [62]],
    [[5], [5]],
    [
      [62, 5],
      [62, 5],
    ],
    [[63], [63]],
    [[6.25], [6.25]],
  ])('never takes part of "62,5" as typed: %j', (values, untyped) =>
    expect(untypedNumbers(values, '62,5')).toEqual(untyped),
  );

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

describe('a thousands-looking comma', () => {
  it.each([['1,000'], ['bodyweight 1,000 kg']])('is ambiguous, so it types no number: %s', text =>
    expect(typedNumbers(text)).toEqual([]),
  );
  it('asks first whether 1000 or 1 was meant', () => {
    expect(untypedNumbers([1000], '1,000')).toEqual([1000]);
    expect(untypedNumbers([1], '1,000')).toEqual([1]);
  });
  it('keeps lists and decimal commas', () => {
    expect(typedNumbers('100 x 5,5,4')).toEqual([100, 5, 5, 4]);
    expect(typedNumbers('62,5')).toEqual([62.5]);
  });
});

describe('typedRoles', () => {
  it.each([
    ['80x8', [80], [8]],
    ['80 for 8', [80], [8]],
    ['62,5 x 8, 8, 7', [62.5], [8, 7]],
    ['80kg x 8', [80], [8]],
    ['8 reps at 60 kg', [60], [8]],
    ['8 x 60 kg', [60], [8]],
    ['20 for 10, 15 for 9', [20, 15], [10, 9]],
    ['80kg 8', [80], []],
    ['60 8', [], []],
  ])('reads %s', (text, loads, reps) => expect(typedRoles(text)).toEqual({ loads, reps }));
});

describe('swappedRoles', () => {
  const set = (load: number, reps: number) => ({ exercise: 'Bench', sets: [{ load, reps }] });
  it('catches load and reps swapped', () => expect(swappedRoles(set(8, 60), 'bench 60 for 8')).toBe(true));
  it('catches one swapped field of an edit', () => expect(swappedRoles({ reps: 60 }, '60 for 8')).toBe(true));
  it.each([
    [set(60, 8), 'bench 60 for 8'],
    [set(62.5, 8), '62,5 x 8, 8, 7'],
    [set(80, 8), '80x8'],
    [set(80, 8), '80kg 8'],
    [set(8, 60), '60 8'],
    [set(10, 10), '10 for 10'],
    [{ exercise: 'Bench', load: 60, reps: 8, expected: { load: 8, reps: 60 } }, '60 for 8'],
  ])('leaves %j from "%s"', (input, text) => expect(swappedRoles(input, text)).toBe(false));
});
