import { describe, expect, it } from 'vitest';
import { emptyForm, validateExercise } from '../../../lib/exercise-edit';
import { formMessage } from '../../shared/forms';
import { exerciseFormFrom, startValues, valuesFromExerciseForm, type ExerciseFormValues } from './exerciseForm';
import { exerciseSchema } from './exerciseSchema';

const taken = new Set(['cable curl']);
const values = (over: Partial<ExerciseFormValues>): ExerciseFormValues => ({
  ...valuesFromExerciseForm(emptyForm()),
  name: 'Face Pull',
  ...over,
});

/** The text of each field's first error, as the form shows it. */
function shown(v: ExerciseFormValues) {
  const result = exerciseSchema(taken).safeParse(v);
  const out: Record<string, string | undefined> = {};
  for (const issue of result.success ? [] : result.error.issues) {
    const field = String(issue.path[0]);
    out[field] ??= formMessage(issue.message) === 'Check this field' ? issue.message : formMessage(issue.message);
  }
  return out;
}

const cases: [string, Partial<ExerciseFormValues>][] = [
  ['a good form', {}],
  ['no name', { name: '  ' }],
  ['a long name', { name: 'x'.repeat(61) }],
  ['a colon in the name', { name: 'Curl: wide' }],
  ['a pipe in the name', { name: 'Curl | wide' }],
  ['a name in use', { name: ' CABLE curl ' }],
  ['a long equipment line', { kit: 'x'.repeat(61) }],
  ['a pipe in an alias', { aliases: 'ok, bad|one' }],
  ['a bad link', { links: 'nonsense' }],
  ['a good link', { links: 'Technique | https://example.com/x\nhttps://example.com/y' }],
];

describe('exerciseSchema', () => {
  it.each(cases)('shows the same messages as validateExercise for %s', (_label, over) => {
    const v = values(over);
    expect(shown(v)).toEqual(validateExercise(exerciseFormFrom(v), taken).errors);
  });
});

describe('aliases another exercise has', () => {
  const issuesOf = (aliases: string, kept?: string[]) =>
    exerciseSchema(new Set(['back squat']), kept)
      .safeParse({ ...startValues(undefined), name: 'Fresh', aliases })
      .error?.issues.map(i => i.message) ?? [];

  it('refuses one that is added, and leaves one the exercise already had', () => {
    expect(issuesOf('Back  Squat')).toEqual(['form.exercise.aliasTaken']);
    expect(issuesOf('Back Squat, fresh', ['back squat'])).toEqual([]);
  });
});
