import { z } from 'zod';
import { parseDateInput, todayIso } from '../../../lib/dates';
import { MEASURES, type MeasureKey } from '../../../lib/profile';
import { RANGES, heightUnit, oneDecimal, type Units } from '../../../lib/units';
import { parseNumber } from '../../shared/forms';

/** What the form accepts for one measurement, in the unit the person types. */
export function measurementRange(units: Units) {
  const [min, max] = RANGES.measurement[units];
  return { min, max, unit: heightUnit(units) };
}

/** One optional field: blank is fine, anything typed must be a number in range with at most one decimal. */
function measurementField(units: Units) {
  const [lo, hi] = RANGES.measurement[units];
  return z.string().superRefine((text, ctx) => {
    if (!text.trim()) return;
    const n = parseNumber(text);
    if (n === null) ctx.addIssue({ code: 'custom', message: 'form.number.invalid' });
    else if (!oneDecimal(n)) ctx.addIssue({ code: 'custom', message: 'form.number.decimals' });
    else if (n < lo) ctx.addIssue({ code: 'custom', message: 'form.measurement.tooLow' });
    else if (n > hi) ctx.addIssue({ code: 'custom', message: 'form.measurement.tooHigh' });
  });
}

/**
 * The measurements form's rules. `takenDates` are the ISO dates that already have an entry, the one being edited left
 * out. Whether at least one field is filled is the state hook's check, because it is about the form, not a field.
 */
export function measurementSchema(units: Units, takenDates: readonly string[]) {
  const fields = Object.fromEntries(MEASURES.map(({ key }) => [key, measurementField(units)])) as Record<
    MeasureKey,
    ReturnType<typeof measurementField>
  >;
  return z.object({
    date: z.string().superRefine((text, ctx) => {
      const iso = parseDateInput(text);
      if (!iso) return void ctx.addIssue({ code: 'custom', message: 'form.date.invalid' });
      if (iso > todayIso()) return void ctx.addIssue({ code: 'custom', message: 'form.date.future' });
      if (takenDates.includes(iso)) ctx.addIssue({ code: 'custom', message: 'form.date.duplicate' });
    }),
    ...fields,
  });
}
