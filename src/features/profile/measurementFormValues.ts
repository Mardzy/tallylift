import { parseDateInput, formatDateInput, todayIso } from '../../../lib/dates';
import { MEASURES, type MeasureKey, type Measurement } from '../../../lib/profile';
import { fromCm, toCm, type Units } from '../../../lib/units';
import { parseNumber } from '../../shared/forms';

/** What the measurements form holds: the date and each field's text as typed. */
export type MeasurementFormValues = { date: string } & Record<MeasureKey, string>;

const blank = () => Object.fromEntries(MEASURES.map(({ key }) => [key, ''])) as Record<MeasureKey, string>;

/** The form's starting text: the entry being edited in the unit of Units, or today with every field blank. */
export function valuesFromMeasurement(entry: Measurement | undefined, units: Units): MeasurementFormValues {
  const values = { date: formatDateInput(entry?.date ?? todayIso()), ...blank() };
  for (const { key } of MEASURES) {
    const cm = entry?.[key];
    if (cm !== undefined) values[key] = String(fromCm(cm, units));
  }
  return values;
}

/** True when no measurement field has text in it. */
export function noMeasurements(values: MeasurementFormValues): boolean {
  return MEASURES.every(({ key }) => !values[key].trim());
}

/**
 * What goes into profile.md for a valid form: the ISO date and each filled field in cm. Blank fields are left out.
 * A field still showing what `old` showed keeps the stored cm, so saving it in inches does not round it (#917).
 */
export function measurementFrom(values: MeasurementFormValues, units: Units, old?: Measurement): Measurement {
  const entry: Measurement = { date: parseDateInput(values.date)! };
  for (const { key } of MEASURES) {
    if (!values[key].trim()) continue;
    const typed = parseNumber(values[key])!;
    const cm = old?.[key];
    entry[key] = cm !== undefined && fromCm(cm, units) === typed ? cm : toCm(typed, units);
  }
  return entry;
}
