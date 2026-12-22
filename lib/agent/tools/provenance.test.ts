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
  it.each([['1,000,000'], ['1,000.5'], ['1.000'], ['1.000.000'], ['1.000,5'], ['1 000'], ['12 000 kg'], ['1 000 000']])(
    'covers every grouping: %s',
    text => expect(typedNumbers(text)).toEqual([]),
  );
  it('leaves ordinary decimals, lists and pairs alone', () => {
    expect(typedNumbers('0.500')).toEqual([0.5]);
    expect(typedNumbers('62.5')).toEqual([62.5]);
    expect(typedNumbers('80 8 100')).toEqual([80, 8, 100]);
    expect(typedNumbers('8 120')).toEqual([8, 120]);
    expect(typedNumbers('100 x 8, 100 x 7')).toEqual([100, 8, 100, 7]);
  });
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
  ])('reads %s', (text, loads, reps) => expect(typedRoles(text)).toEqual({ loads, reps, ambiguous: [] }));
});

describe('an "@" with no unit', () => {
  it.each([
    [60, 8],
    [8, 60],
  ])('asks for either order: load %i reps %i', (load, reps) =>
    expect(swappedRoles({ load, reps }, 'bench 8 @ 60')).toBe(true),
  );
  it.each([
    [60, 8],
    [8, 60],
    [8, 7],
  ])('asks with a rep list after it: load %i reps %i', (load, reps) =>
    expect(swappedRoles({ load, reps }, 'bench 8 @ 60, 8, 7')).toBe(true),
  );
  it('lists its numbers as ambiguous', () => {
    expect(typedRoles('8 @ 60, 8, 7')).toEqual({ loads: [], reps: [], ambiguous: [8, 60, 7] });
    expect(typedRoles('60 @ 8, 8, 7').ambiguous).toEqual([60, 8, 7]);
  });
  it('is settled by "reps" or a unit, with or without a list', () => {
    expect(swappedRoles({ load: 60, reps: 8 }, 'bench 8 reps @ 60')).toBe(false);
    expect(swappedRoles({ load: 60, reps: 8 }, 'bench 60 kg @ 8, 8, 7')).toBe(false);
  });
  it.each([['1.000 kg x 5'], ['12 000 x 5'], ['1 000 kg']])('reads no role from a thousands number: %s', text =>
    expect(typedRoles(text)).toEqual({ loads: [], reps: [], ambiguous: [] }),
  );
  it('does not ask when a unit says which is which', () => {
    expect(swappedRoles({ load: 60, reps: 8 }, 'bench 60 kg @ 8')).toBe(false);
    expect(swappedRoles({ load: 60, reps: 8 }, 'bench 8 reps @ 60 kg')).toBe(false);
  });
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
