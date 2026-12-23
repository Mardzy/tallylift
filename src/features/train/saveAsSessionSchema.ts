import { z } from 'zod';

/** What the person fills in on "Save as a session". */
export interface SaveAsSessionValues {
  name: string;
  /** Where the session goes: at the end of the rotation, or kept as a spare. */
  where: 'spare' | 'rotation';
}

/**
 * The sheet's rules: the same session-name rules as the splits' session form (a feature may not import another, so
 * they are written out here, with the same message keys), plus the rotation-or-spare choice. `others` are the
 * split's sessions. Errors are message keys. A third copy of the name rules lives in `lib/program` (`validateSession`);
 * the schema test checks that they agree.
 */
export function saveAsSessionSchema(others: readonly string[]) {
  const taken = others.map(o => o.toLowerCase());
  return z.object({
    name: z.string().superRefine((text, ctx) => {
      const name = text.trim();
      if (!name) return void ctx.addIssue({ code: 'custom', message: 'form.session.nameRequired' });
      if (name.length > 50) return void ctx.addIssue({ code: 'custom', message: 'form.session.nameTooLong' });
      if (/[|\n#]/.test(name)) return void ctx.addIssue({ code: 'custom', message: 'form.session.nameChars' });
      if (taken.includes(name.toLowerCase())) ctx.addIssue({ code: 'custom', message: 'form.session.nameTaken' });
    }),
    where: z.enum(['spare', 'rotation']),
  });
}
