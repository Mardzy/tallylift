import { z } from 'zod';
import { parseDateInput, todayIso } from '../../../lib/dates';
import { RANGES, oneDecimal, weightUnit, type Units } from '../../../lib/units';
import { parseNumber } from '../../shared/forms';

/** The earliest date an entry can have. */
const EARLIEST_ENTRY = '1900-01-01';
const MANY_DECIMALS = /^\d+[.,]\d{2,}$/;

/** What the form accepts for weight, in the unit the person types. */
export function weightRange(units: Units) {
  const [min, max] = RANGES.weight[units];
  return { min, max, unit: weightUnit(units) };
}

/**
 * The bodyweight form's rules. `takenDates` are the ISO dates that already have an entry, the one being edited left
 * out. Errors are message keys; `formMessage` turns them into text.
 */
export function weightSchema(units: Units, takenDates: readonly string[]) {
  const [lo, hi] = RANGES.weight[units];
  return z.object({
    date: z.string().superRefine((text, ctx) => {
      const iso = parseDateInput(text);
      if (!iso) return void ctx.addIssue({ code: 'custom', message: 'form.date.invalid' });
      if (iso > todayIso()) return void ctx.addIssue({ code: 'custom', message: 'form.date.future' });
      if (iso < EARLIEST_ENTRY) return void ctx.addIssue({ code: 'custom', message: 'form.date.tooOld' });
      if (takenDates.includes(iso)) ctx.addIssue({ code: 'custom', message: 'form.date.duplicate' });
    }),
    weight: z.string().superRefine((text, ctx) => {
      if (!text.trim()) return void ctx.addIssue({ code: 'custom', message: 'form.required' });
      const n = parseNumber(text);
      // "82.456" reads as null (it could be a thousands mark), but 20-400 kg has no thousands: say what to fix.
      if (n === null) {
        const decimals = MANY_DECIMALS.test(text.trim());
        ctx.addIssue({ code: 'custom', message: decimals ? 'form.weight.decimals' : 'form.number.invalid' });
      } else if (!oneDecimal(n)) ctx.addIssue({ code: 'custom', message: 'form.weight.decimals' });
      else if (n < lo) ctx.addIssue({ code: 'custom', message: 'form.weight.tooLow' });
      else if (n > hi) ctx.addIssue({ code: 'custom', message: 'form.weight.tooHigh' });
    }),
  });
}
