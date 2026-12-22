import { describe, expect, it } from 'vitest';
import type { ProgramSession } from '../../../lib/program';
import { moveRow, rowsFromSession, workoutProblems, workoutSession, type WorkoutRow } from './logWorkout';

const slot = (exercise: string, sets: string) => ({ exercise, sets, rpe: '', notes: '' });
const copy: ProgramSession = {
  name: 'Pull A',
  description: '',
  extra: '',
  sections: [
    { name: 'Main', slots: [slot('Row', '3 x 8-12'), slot('Curl', '2×10')] },
    { name: 'Finish', slots: [slot('Face Pull', 'to failure')] },
  ],
};
const row = (over: Partial<WorkoutRow> = {}): WorkoutRow => ({ exercise: 'Row', sets: 3, reps: '8-12', ...over });

describe('rowsFromSession', () => {
  it('reads sets and reps from every section, with defaults for a slot it cannot read', () => {
    expect(rowsFromSession(copy)).toEqual([
      { exercise: 'Row', sets: 3, reps: '8-12' },
      { exercise: 'Curl', sets: 2, reps: '10' },
      { exercise: 'Face Pull', sets: 3, reps: '8-12' },
    ]);
  });
});

describe('workoutProblems', () => {
  it('is empty for a name and valid rows', () => expect(workoutProblems('Legs', [row()])).toEqual([]));
  it('wants a name without | # or a line break', () => {
    for (const name of ['', '  ', 'a|b', 'a#b', 'a\nb'])
      expect(workoutProblems(name, [row()])).toEqual([{ code: 'name' }]);
  });
  it('wants an exercise', () => expect(workoutProblems('Legs', [])).toEqual([{ code: 'noExercises' }]));
  it('numbers each bad row from 1', () => {
    expect(workoutProblems('Legs', [row(), row({ sets: 11 }), row({ sets: 0, reps: 'x' })])).toEqual([
      { code: 'sets', row: 2 },
      { code: 'sets', row: 3 },
      { code: 'reps', row: 3 },
    ]);
  });
});

describe('workoutSession', () => {
  it('makes one section with a sets x reps line per exercise', () => {
    const s = workoutSession(' Legs ', [row({ sets: 2, reps: '10' }), row({ exercise: 'Curl' })]);
    expect(s.name).toBe('Legs');
    expect(s.sections).toHaveLength(1);
    expect(s.sections[0]!.slots.map(k => [k.exercise, k.sets])).toEqual([
      ['Row', '2 x 10'],
      ['Curl', '3 x 8-12'],
    ]);
  });
});

describe('moveRow', () => {
  it('swaps with the neighbour', () => {
    expect(moveRow(['a', 'b', 'c'], 1, -1)).toEqual(['b', 'a', 'c']);
    expect(moveRow(['a', 'b', 'c'], 1, 1)).toEqual(['a', 'c', 'b']);
  });
  it('leaves the ends where they are', () => {
    expect(moveRow(['a', 'b'], 0, -1)).toEqual(['a', 'b']);
    expect(moveRow(['a', 'b'], 1, 1)).toEqual(['a', 'b']);
  });
});
