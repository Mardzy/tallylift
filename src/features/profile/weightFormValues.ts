import { parseDateInput, formatDateInput, todayIso } from '../../../lib/dates';
import type { WeightEntry } from '../../../lib/profile';
import { fromKg, toKg, type Units } from '../../../lib/units';
import { parseNumber } from '../../shared/forms';

/** What the bodyweight form holds: the text as typed. */
export interface WeightFormValues {
  date: string;
  weight: string;
}

/** The form's starting text: the entry being edited, or today with the weight blank. */
export function valuesFromWeight(entry: WeightEntry | undefined, units: Units): WeightFormValues {
  return entry
    ? { date: formatDateInput(entry.date), weight: String(fromKg(entry.kg, units)) }
    : { date: formatDateInput(todayIso()), weight: '' };
}

/** What goes into profile.md for a valid form: the ISO date and the weight in kg. */
export function weightEntryFrom(values: WeightFormValues, units: Units): WeightEntry {
  return { date: parseDateInput(values.date)!, kg: toKg(parseNumber(values.weight)!, units) };
}
