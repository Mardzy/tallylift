// Pure helpers for Add activity: what is wrong with the form, and the activity it makes.
import type { ActivityInput } from '../../../lib/cardio';

/** What is wrong with the form. Codes, not sentences: the strings turn them into text. */
export type ActivityProblem = 'name' | 'minutes' | 'calories';

export interface ActivityForm {
  name: string;
  /** Typed: "45". */
  minutes: string;
  /** Typed, optional: "520". */
  calories: string;
  note: string;
}

export const EMPTY_FORM: ActivityForm = { name: '', minutes: '', calories: '', note: '' };

const WHOLE = /^\d+$/;

/** Everything wrong with the form, in the order it shows the fields. */
export function activityProblems(form: ActivityForm): ActivityProblem[] {
  const problems: ActivityProblem[] = [];
  const name = form.name.trim();
  if (!name || /[\n\r]/.test(name)) problems.push('name');
  const minutes = form.minutes.trim();
  if (!WHOLE.test(minutes) || Number(minutes) < 1) problems.push('minutes');
  const calories = form.calories.trim();
  if (calories && (!WHOLE.test(calories) || Number(calories) < 1)) problems.push('calories');
  return problems;
}

/** The activity to write. Call only when `activityProblems` is empty. */
export function activityOf(form: ActivityForm): ActivityInput {
  const calories = form.calories.trim();
  return {
    name: form.name.trim(),
    minutes: Number(form.minutes.trim()),
    calories: calories ? Number(calories) : null,
    // A line break in the note would end the line; the form's one box is flattened to one line.
    note: form.note.replace(/\s*[\r\n]+\s*/g, ' ').trim(),
  };
}
