import { describe, expect, it } from 'vitest';
import { setReps } from './set-scheme.ts';

describe('setReps', () => {
  it('reads the cells the app writes', () => {
    expect(setReps('3 x 8-12')).toEqual(['8-12', '8-12', '8-12']);
    expect(setReps('2x5')).toEqual(['5', '5']);
  });

  it('reads a counted cell set by set, as the coach plugin writes it', () => {
    const cell = '3 sets: top x 6–10; back-off (20–25% lighter) x 6–10; set 3 x AMRAP (30 s rest, back-off weight)';
    expect(setReps(cell)).toEqual(['6-10', '6-10', 'AMRAP']);
    expect(setReps('2 sets: top x 6–10; back-off x 6–10 (no set 3)')).toEqual(['6-10', '6-10']);
    expect(setReps('2 sets x 12–20, same weight every set')).toEqual(['12-20', '12-20']);
  });

  it('keeps the set count when no reps are named, and repeats the last named reps', () => {
    expect(setReps('2 sets: 10.2 then 7.9')).toEqual(['8-12', '8-12']);
    expect(setReps('3 sets: all x 10')).toEqual(['10', '10', '10']);
  });

  it('reads "N x R" inside a hand-written cell', () => {
    expect(setReps('**2 x 5**')).toEqual(['5', '5']);
    expect(setReps('Warm-up, then 2 x 8')).toEqual(['8', '8']);
    expect(setReps('3-4 x 8-12')).toEqual(['8-12', '8-12', '8-12', '8-12']);
  });

  it('falls back to 3 x 8-12', () => {
    expect(setReps('')).toEqual(['8-12', '8-12', '8-12']);
  });
});
