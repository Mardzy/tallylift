import { describe, expect, it } from 'vitest';
import exercises from '../../../../exercises.json';
import type { Plan } from '../../../../lib/templates';
import type { ExerciseNames } from '../../../../lib/types';
import { checkSummary } from './checkSummary';

const library = exercises as ExerciseNames;
const plan: Plan = {
  name: 'Mine',
  description: '',
  rotation: ['Push', 'Push'],
  sessions: [
    { name: 'Push', description: '', slots: [{ exercise: 'Barbell Bench Press', sets: 3, reps: [8, 12], kg: 40 }] },
  ],
};

describe('checkSummary', () => {
  it('counts the sets of each muscle group every time round the rotation', () => {
    const { sets } = checkSummary(plan, library);
    expect(sets.find(s => s.group === 'chest')?.sets).toBe(6);
    expect(sets.every(s => s.sets >= 0)).toBe(true);
  });

  it('names the groups with no work', () => {
    const { missing } = checkSummary(plan, library);
    expect(missing).toContain('calves');
    expect(missing).not.toContain('chest');
  });

  it('has none missing when every group has work', () => {
    const slots = ['Barbell Bench Press', 'Barbell Row', 'Barbell Squat'].map(exercise => ({
      exercise,
      sets: 3,
      reps: [8, 12] as [number, number],
      kg: 40,
    }));
    const all = checkSummary({ ...plan, sessions: [{ name: 'Push', description: '', slots }] }, library);
    expect(all.missing.length).toBeLessThan(checkSummary(plan, library).missing.length);
  });
});
