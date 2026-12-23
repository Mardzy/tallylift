import { afterEach, describe, expect, it } from 'vitest';
import { clearChosenDay, readDoneByHand, readOpenExercise, writeDoneByHand, writeOpenExercise } from './trainProgress';

afterEach(() => localStorage.clear());

describe('trainProgress', () => {
  it('reads nothing for a day never saved', () => {
    expect(readDoneByHand('2026-12-01')).toEqual([]);
    expect(readOpenExercise('2026-12-01')).toBeNull();
  });

  it('round-trips per day, under the keys the app always used', () => {
    writeDoneByHand('2026-12-01', ['bench']);
    writeOpenExercise('2026-12-01', 'squat');
    expect(readDoneByHand('2026-12-01')).toEqual(['bench']);
    expect(readOpenExercise('2026-12-01')).toBe('squat');
    expect(localStorage.getItem('tallylift.done.2026-12-01')).toBe('["bench"]');
    expect(localStorage.getItem('tallylift.ex.2026-12-01')).toBe('"squat"');
    expect(readDoneByHand('2026-12-02')).toEqual([]);
  });

  it('ignores values of the wrong shape', () => {
    localStorage.setItem('tallylift.done.2026-12-01', '{"a":1}');
    localStorage.setItem('tallylift.ex.2026-12-01', '5');
    expect(readDoneByHand('2026-12-01')).toEqual([]);
    expect(readOpenExercise('2026-12-01')).toBeNull();
  });

  it('reads a corrupt value as nothing', () => {
    localStorage.setItem('tallylift.done.2026-12-01', 'not json');
    localStorage.setItem('tallylift.ex.2026-12-01', '"unterminated');
    expect(readDoneByHand('2026-12-01')).toEqual([]);
    expect(readOpenExercise('2026-12-01')).toBeNull();
  });

  it('forgets the chosen day', () => {
    localStorage.setItem('tallylift.date', '2026-12-01');
    clearChosenDay();
    expect(localStorage.getItem('tallylift.date')).toBeNull();
  });
});
