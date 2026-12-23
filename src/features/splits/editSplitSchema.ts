import { z } from 'zod';

export interface EditSplitValues {
  name: string;
  description: string;
}

/** The Edit split form's rules. Errors are message keys; `formMessage` turns them into text. */
export const editSplitSchema = z.object({
  name: z.string().superRefine((text, ctx) => {
    if (!text.trim()) return void ctx.addIssue({ code: 'custom', message: 'form.split.nameRequired' });
    if (/[\n|]/.test(text)) ctx.addIssue({ code: 'custom', message: 'form.split.nameChars' });
  }),
  description: z.string(),
});
