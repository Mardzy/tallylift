import { describe, expect, it } from 'vitest';
import { formMessage } from '../../../shared/forms';
import { slotSchema } from './slotSchema';

const ok = { exercise: 'cable-curl', sets: '3 x 12', rpe: '', notes: '', superset: false };
const firstMessage = (values: object) => {
  const result = slotSchema.safeParse(values);
  return result.success ? null : result.error.issues[0]?.message;
};

describe('slotSchema', () => {
  it('accepts an exercise with sets', () => {
    expect(slotSchema.safeParse(ok).success).toBe(true);
  });

  it('needs an exercise and sets', () => {
    expect(firstMessage({ ...ok, exercise: ' ' })).toBe('form.slot.exerciseRequired');
    expect(firstMessage({ ...ok, sets: '  ' })).toBe('form.slot.setsRequired');
  });

  it('limits sets to 200 and notes to 400 characters', () => {
    expect(firstMessage({ ...ok, sets: 'x'.repeat(201) })).toBe('form.slot.tooLong');
    expect(firstMessage({ ...ok, notes: 'x'.repeat(401) })).toBe('form.slot.tooLong');
    expect(slotSchema.safeParse({ ...ok, notes: 'x'.repeat(400) }).success).toBe(true);
  });

  it('keeps the words the app showed before', () => {
    expect(formMessage('form.slot.exerciseRequired')).toBe('Choose an exercise');
    expect(formMessage('form.slot.setsRequired')).toBe('Sets x reps is required, e.g. 3 x 6–10');
    expect(formMessage('form.slot.tooLong')).toBe('Text is too long');
  });
});
