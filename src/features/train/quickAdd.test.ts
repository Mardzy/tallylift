import { describe, expect, it } from 'vitest';
import type { ExerciseNames } from '../../../lib/types';
import { exerciseOptions, fieldProblems, isDay, startExercise } from './quickAdd';

const names = {
  squat: { name: 'Squat' },
  bench: { name: 'Bench Press' },
  old: { name: 'Old Lift', archived: true },
  plain: {},
} as unknown as ExerciseNames;

describe('exerciseOptions', () => {
  it('drops archived exercises and sorts by name', () => {
    expect(exerciseOptions(names).map(o => o.id)).toEqual(['bench', 'plain', 'squat']);
  });
  it('falls back to the id when there is no name', () => {
    expect(exerciseOptions(names).find(o => o.id === 'plain')?.name).toBe('plain');
  });
});

describe('exerciseOptions duplicates', () => {
  const twin = (kit: string) => ({ name: 'Bayesian Curl', kit, side: 'L/R' });
  it('tells same-named exercises apart by their kit', () => {
    const opts = exerciseOptions({ A: twin('D handle'), B: twin('Low pulley') } as unknown as ExerciseNames);
    expect(opts.map(o => o.name)).toEqual(['Bayesian Curl (D handle)', 'Bayesian Curl (Low pulley)']);
  });
  it('falls back to the id when the kit does not tell them apart', () => {
    const opts = exerciseOptions({ A: twin(''), B: twin('') } as unknown as ExerciseNames);
    expect(opts.map(o => o.name)).toEqual(['Bayesian Curl (A)', 'Bayesian Curl (B)']);
  });
  it('groups names that differ only in case or spaces', () => {
    const opts = exerciseOptions({
      A: twin('X'),
      B: { ...twin('Y'), name: 'bayesian curl ' },
    } as unknown as ExerciseNames);
    expect(opts.map(o => o.id).sort()).toEqual(['A', 'B']);
    expect(opts.every(o => /\((X|Y)\)$/.test(o.name))).toBe(true);
  });
  it('never lists one name twice', () => {
    const opts = exerciseOptions({
      A: twin('X'),
      B: twin('X'),
      C: twin('Y'),
      D: { name: 'Squat' },
    } as unknown as ExerciseNames);
    expect(new Set(opts.map(o => o.name)).size).toBe(opts.length);
  });
});

describe('startExercise', () => {
  const options = exerciseOptions(names);
  it('starts on the planned exercise when it is offered', () => expect(startExercise(options, 'squat')).toBe('squat'));
  it('starts on the first one otherwise', () => {
    expect(startExercise(options, 'old')).toBe('bench');
    expect(startExercise(options, undefined)).toBe('bench');
  });
  it('is empty when nothing is offered', () => expect(startExercise([], 'squat')).toBe(''));
});

describe('isDay', () => {
  it('accepts only yyyy-mm-dd', () => {
    expect(isDay('2026-12-22')).toBe(true);
    expect(isDay('')).toBe(false);
    expect(isDay('22/12/2026')).toBe(false);
  });
});

describe('fieldProblems (#754)', () => {
  const options = [{ id: 'Bench', name: 'Bench' }];
  it('names a future day and an exercise that is not offered', () => {
    expect(fieldProblems({ day: '2099-01-01', today: '2026-12-25', options, exercise: 'Nope' })).toEqual({
      dayError: "The date can't be in the future",
      exerciseError: 'Choose an exercise',
    });
  });
  it('is quiet for today, a past day, a listed exercise, or no exercises at all', () => {
    expect(fieldProblems({ day: '2026-12-25', today: '2026-12-25', options, exercise: 'Bench' })).toEqual({
      dayError: undefined,
      exerciseError: undefined,
    });
    expect(
      fieldProblems({ day: '2026-01-01', today: '2026-12-25', options: [], exercise: '' }).exerciseError,
    ).toBeUndefined();
  });
});
