import { z } from 'zod';
import { ageOn, dmyToIso, todayIso } from '../../../lib/dates';
import { RANGES, oneDecimal, type Units } from '../../../lib/units';
import { parseNumber } from '../../shared/forms';
import { heightNumber } from './profileForm';

/** What the form accepts for height, in the unit the person types (cm, or total inches behind feet and inches). */
export function heightRange(units: Units) {
  const [min, max] = RANGES.height[units];
  return { min, max, unit: units === 'metric' ? 'cm' : 'in' };
}

/** The Edit profile form's rules. Errors are message keys; `formMessage` turns them into text. */
export function profileSchema(units: Units) {
  const [lo, hi] = RANGES.height[units];
  return z.object({
    birthDate: z.string().superRefine((text, ctx) => {
      if (!text.trim()) return;
      const iso = dmyToIso(text);
      if (!iso) return void ctx.addIssue({ code: 'custom', message: 'form.date.invalid' });
      if (iso > todayIso()) return void ctx.addIssue({ code: 'custom', message: 'form.date.future' });
      const age = ageOn(iso, todayIso());
      if (age > 110) ctx.addIssue({ code: 'custom', message: 'form.birthDate.tooOld' });
      else if (age < 10) ctx.addIssue({ code: 'custom', message: 'form.birthDate.tooYoung' });
    }),
    height: z.string().superRefine((text, ctx) => {
      if (!text.trim()) return;
      const n = parseNumber(heightNumber(text, units));
      if (n === null) ctx.addIssue({ code: 'custom', message: 'form.number.invalid' });
      else if (!oneDecimal(n)) ctx.addIssue({ code: 'custom', message: 'form.number.decimals' });
      else if (n < lo) ctx.addIssue({ code: 'custom', message: 'form.height.tooLow' });
      else if (n > hi) ctx.addIssue({ code: 'custom', message: 'form.height.tooHigh' });
    }),
    goals: z.string().superRefine((text, ctx) => {
      if (text.split('\n').some(g => g.trim().length > 200))
        ctx.addIssue({ code: 'custom', message: 'form.goals.tooLong' });
    }),
  });
}
