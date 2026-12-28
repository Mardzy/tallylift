import { z } from 'zod';

/** The slot form's rules. Errors are message keys. Same limits as `validateSlot` in lib/program. */
export const slotSchema = z.object({
  exercise: z.string().refine(v => v.trim() !== '', { error: 'form.slot.exerciseRequired' }),
  sets: z.string().superRefine((text, ctx) => {
    if (!text.trim()) return void ctx.addIssue({ code: 'custom', message: 'form.slot.setsRequired' });
    if (text.length > 200) ctx.addIssue({ code: 'custom', message: 'form.slot.tooLong' });
  }),
  rpe: z.string(),
  notes: z.string().max(400, { error: 'form.slot.tooLong' }),
  /** "Superset with next" (#971). Kept as a tag in the Notes cells of both exercises, not as a column. */
  superset: z.boolean(),
});

export type SlotValues = z.infer<typeof slotSchema>;
