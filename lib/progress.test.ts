import { describe, expect, it } from 'vitest';
import { estimatedOneRepMax, mondayOf, muscleGroup, personalRecords, weeklyVolume } from './progress';
import type { ExerciseNames, Logs, LogSet } from './types';

const day = (...actual: [string, LogSet[]][]) => ({
  session: 'Push',
  status: 'done',
  plan: [],
  actual: actual.map(([exercise, sets]) => ({ exercise, sets })),
});
const set = (load: string, reps: string): LogSet => ({ load, reps });
const names: ExerciseNames = {
  Bench: { name: 'Bench Press', kit: 'barbell', side: '', primaryMuscles: ['chest'] },
  Dip: { name: 'Dip', kit: '', side: '', primaryMuscles: ['triceps'] },
  Row: { name: 'Row', kit: '', side: '', primaryMuscles: ['back-lats'] },
};

describe('personalRecords', () => {
  it('takes the heaviest set and the best estimated 1RM, which can be different sets', () => {
    const logs: Logs = {
      '2026-12-01': day(['Bench', [set('100', '2'), set('90', '10')]]),
      '2026-12-08': day(['Bench', [set('100', '2'), set('80', 'AMRAP')]]),
    };
    const [bench] = personalRecords(logs, names);
    expect(bench).toMatchObject({ name: 'Bench Press', kit: 'barbell', bodyweight: false });
    expect(bench!.heaviest).toEqual({ load: '100', reps: '2', date: '2026-12-01' });
    expect(bench!.oneRepMax).toEqual({ kg: 120, set: { load: '90', reps: '10', date: '2026-12-01' } });
  });

  it('compares added weight then reps for bodyweight exercises', () => {
    const logs: Logs = {
      '2026-12-01': day(['Dip', [set('BW-10', '12'), set('BW', '8')]]),
      '2026-12-08': day(['Dip', [set('BW', '11')]]),
    };
    expect(personalRecords(logs, names)[0]).toMatchObject({
      bodyweight: true,
      oneRepMax: null,
      heaviest: { load: 'BW', reps: '11', date: '2026-12-08' },
    });
  });

  it('keeps an unknown name as written and sorts by name', () => {
    const logs: Logs = { '2026-12-01': day(['Zercher', [set('60', '5')]], ['Bench', [set('60', '1')]]) };
    expect(personalRecords(logs, names).map(r => r.name)).toEqual(['Bench Press', 'Zercher']);
    expect(estimatedOneRepMax(60, 1)).toBe(60);
  });
});

describe('weeklyVolume', () => {
  it('counts sets per muscle in Monday weeks, newest first, across a year end', () => {
    const logs: Logs = {
      '2026-12-28': day(['Bench', [set('60', '5'), set('60', '5')]], ['Nope', [set('1', '1')]]),
      '2027-01-03': day(['Row', [set('50', '8')]], ['Bench', [set('60', '5')]]),
      '2026-12-27': day(['Dip', [set('BW', '8')]]),
      '2027-01-04': day(['Dip', []]),
    };
    expect(weeklyVolume(logs, names)).toEqual([
      {
        week: '2026-12-28',
        muscles: [
          { muscle: 'chest', sets: 3 },
          { muscle: 'back', sets: 1 },
          { muscle: 'other', sets: 1 },
        ],
      },
      { week: '2026-12-21', muscles: [{ muscle: 'triceps', sets: 1 }] },
    ]);
  });

  it('reads catalog and coach muscle names', () => {
    expect(['lats', 'back', 'back-upper', 'forearms', undefined].map(muscleGroup)).toEqual([
      'back',
      'back',
      'back',
      'forearms',
      'other',
    ]);
    expect(mondayOf('2027-01-03')).toBe('2026-12-28');
  });

  it("puts every word of the coach table's muscle column in a group", () => {
    const words = {
      abs: 'abdominals',
      'back-lats': 'back',
      'back-upper': 'back',
      biceps: 'biceps',
      calves: 'calves',
      chest: 'chest',
      forearms: 'forearms',
      glutes: 'glutes',
      hamstrings: 'hamstrings',
      'lower-back': 'back',
      quads: 'quadriceps',
      'shoulders-front': 'shoulders',
      'shoulders-rear': 'shoulders',
      'shoulders-side': 'shoulders',
      triceps: 'triceps',
    };
    expect(Object.fromEntries(Object.keys(words).map(w => [w, muscleGroup(w)]))).toEqual(words);
  });
});
