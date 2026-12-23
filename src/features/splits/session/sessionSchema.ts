import { z } from 'zod';

/** The session form's rules. `others` are the names of the split's other sessions. Errors are message keys. */
export function sessionSchema(others: readonly string[]) {
  const taken = others.map(o => o.toLowerCase());
  return z.object({
    name: z.string().superRefine((text, ctx) => {
      const name = text.trim();
      if (!name) return void ctx.addIssue({ code: 'custom', message: 'form.session.nameRequired' });
      if (name.length > 50) return void ctx.addIssue({ code: 'custom', message: 'form.session.nameTooLong' });
      if (/[|\n#]/.test(name)) return void ctx.addIssue({ code: 'custom', message: 'form.session.nameChars' });
      if (taken.includes(name.toLowerCase())) ctx.addIssue({ code: 'custom', message: 'form.session.nameTaken' });
    }),
    description: z.string(),
  });
}
