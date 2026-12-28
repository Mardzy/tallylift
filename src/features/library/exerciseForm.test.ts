import { describe, expect, it } from 'vitest';
import type { ExerciseDisplay } from '../../../lib/types';
import { exerciseFormFrom, exerciseToSave, startValues } from './exerciseForm';

const curl: ExerciseDisplay = {
  name: 'Cable Curl',
  kit: 'rope',
  side: '',
  equipment: 'cable',
  primaryMuscles: ['biceps'],
  level: 'expert',
  mechanic: 'isolation',
  category: 'strength',
  aliases: ['rope curl'],
  cues: ['Elbows still'],
  archived: true,
};

describe('exercise form values', () => {
  it('starts blank for a new exercise and from the exercise when editing', () => {
    expect(startValues(undefined)).toMatchObject({ name: '', equipment: 'cable', sideSeparately: false });
    expect(startValues({ ...curl, side: 'L/R' })).toMatchObject({
      name: 'Cable Curl',
      kit: 'rope',
      muscle: 'biceps',
      level: 'expert',
      aliases: 'rope curl',
      cues: 'Elbows still',
      sideSeparately: true,
    });
  });

  it('turns the side switch back into L/R or nothing', () => {
    expect(exerciseFormFrom({ ...startValues(curl), sideSeparately: true }).side).toBe('L/R');
    expect(exerciseFormFrom(startValues(curl)).side).toBe('');
  });
});

describe('exerciseToSave', () => {
  it('marks a new exercise custom', () => {
    expect(exerciseToSave(undefined, { ...curl, name: 'Face Pull' })).toMatchObject({
      name: 'Face Pull',
      custom: true,
    });
  });

  it('keeps what the form does not hold and drops cleared cues', () => {
    const { cues: _cues, aliases: _aliases, ...value } = curl;
    const saved = exerciseToSave(curl, { ...value, aliases: [] });
    expect(saved.archived).toBe(true);
    expect(saved.cues).toBeUndefined();
  });

  it('keeps the old name as an alias after a rename, once', () => {
    const renamed = { ...curl, name: 'Cable Biceps Curl', aliases: ['rope curl'] };
    expect(exerciseToSave(curl, renamed).aliases).toEqual(['rope curl', 'Cable Curl']);
    expect(exerciseToSave(curl, { ...renamed, aliases: ['Cable Curl'] }).aliases).toEqual(['Cable Curl']);
    expect(exerciseToSave(curl, curl).aliases).toEqual(['rope curl']);
  });
});
