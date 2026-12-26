import { describe, expect, it } from 'vitest';
import { datesUpTo } from './datesUpTo';

describe('datesUpTo', () => {
  it('leaves out a plan dated after today', () => {
    expect(datesUpTo({ '2026-12-10': 1, '2026-12-11': 1, '2026-12-12': 1 }, '2026-12-11')).toEqual([
      '2026-12-10',
      '2026-12-11',
    ]);
  });
});
