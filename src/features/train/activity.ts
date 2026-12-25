// Pure helpers for Add activity: what is wrong with the form, and the activity it makes.
import { nameReadsBack, type ActivityInput } from '../../../lib/cardio';

/** What is wrong with the form. Codes, not sentences: the strings turn them into text. */
export type ActivityProblem = 'name' | 'nameLong' | 'nameRead' | 'minutes' | 'calories' | 'note' | 'date';

export interface ActivityForm {
  name: string;
  /** Typed: "45". */
  minutes: string;
  /** Typed, optional: "520". */
  calories: string;
  note: string;
}

/** Limits: a name like a session name, a day of minutes, a note of a few lines. */
export const NAME_MAX = 50;
export const MINUTES_MAX = 1440;
export const NOTE_MAX = 500;

export const EMPTY_FORM: ActivityForm = { name: '', minutes: '', calories: '', note: '' };

const WHOLE = /^\d+$/;
const whole = (text: string) => WHOLE.test(text) && Number.isSafeInteger(Number(text)) && Number(text) >= 1;

/** Everything wrong with the form, in the order it shows the fields. */
export function activityProblems(form: ActivityForm): ActivityProblem[] {
  const problems: ActivityProblem[] = [];
  const name = form.name.trim();
  if (!name || /[\n\r]/.test(name)) problems.push('name');
  else if (name.length > NAME_MAX) problems.push('nameLong');
  else if (!nameReadsBack(name)) problems.push('nameRead');
  const minutes = form.minutes.trim();
  if (!whole(minutes) || Number(minutes) > MINUTES_MAX) problems.push('minutes');
  const calories = form.calories.trim();
  if (calories && !whole(calories)) problems.push('calories');
  if (form.note.trim().length > NOTE_MAX) problems.push('note');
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
