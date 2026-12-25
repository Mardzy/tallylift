import { z } from 'zod';
import { ageOn, parseDateInput, todayIso } from '../../../lib/dates';
import { RANGES, formatHeight, oneDecimal, toCm, type Units } from '../../../lib/units';
import { parseNumber } from '../../shared/forms';
import { heightNumber } from './profileForm';

/** What the form accepts for height, in the unit the person types (cm, or total inches behind feet and inches). */
export function heightRange(units: Units) {
  const [min, max] = RANGES.height[units];
  if (units === 'metric') return { min, max, unit: 'cm' };
  return {
    min,
    max,
    unit: 'in',
    minText: formatHeight(toCm(min, units), units),
    maxText: formatHeight(toCm(max, units), units),
  };
}

/** The Edit profile form's rules. Errors are message keys; `formMessage` turns them into text. */
export function profileSchema(units: Units) {
  const [lo, hi] = RANGES.height[units];
  return z.object({
    birthDate: z.string().superRefine((text, ctx) => {
      if (!text.trim()) return;
      const iso = parseDateInput(text);
      if (!iso) return void ctx.addIssue({ code: 'custom', message: 'form.date.invalid' });
      if (iso > todayIso()) return void ctx.addIssue({ code: 'custom', message: 'form.date.future' });
      const age = ageOn(iso, todayIso());
      if (age > 110) ctx.addIssue({ code: 'custom', message: 'form.birthDate.tooOld' });
      else if (age < 10) ctx.addIssue({ code: 'custom', message: 'form.birthDate.tooYoung' });
    }),
    height: z.string().superRefine((text, ctx) => {
      if (!text.trim()) return;
      const n = parseNumber(heightNumber(text, units));
      if (n === null) {
        ctx.addIssue({
          code: 'custom',
          message: units === 'metric' ? 'form.number.invalid' : 'form.height.imperialFormat',
        });
      } else if (!oneDecimal(n)) ctx.addIssue({ code: 'custom', message: 'form.number.decimals' });
      else if (n < lo) ctx.addIssue({ code: 'custom', message: 'form.height.tooLow' });
      else if (n > hi) ctx.addIssue({ code: 'custom', message: 'form.height.tooHigh' });
    }),
    goals: z.string().superRefine((text, ctx) => {
      if (text.split('\n').some(g => g.trim().length > 200))
        ctx.addIssue({ code: 'custom', message: 'form.goals.tooLong' });
    }),
  });
}
