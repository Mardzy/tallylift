import { z } from 'zod';
import { addsTakenAlias, nameKey, parseLinks } from '../../../lib/exercise-edit';

export const NAME_MAX = 60;
export const KIT_MAX = 60;

/**
 * The form's rules, the same as `validateExercise` in lib/exercise-edit.ts (a test holds them together). Errors are
 * message keys for `formMessage`; a bad link's message is its own sentence, since it names the line.
 * `taken` holds the `nameKey`s other exercises use (`takenNames` in lib/exercise-edit.ts), and `keptAliases` the
 * aliases the edited exercise already has.
 */
export function exerciseSchema(taken: { has(name: string): boolean }, keptAliases: readonly string[] = []) {
  return z.object({
    name: z.string().superRefine((text, ctx) => {
      const name = text.trim();
      const add = (message: string) => ctx.addIssue({ code: 'custom', message });
      if (!name) add('form.exercise.nameRequired');
      else if (name.length > NAME_MAX) add('form.exercise.nameTooLong');
      else if (/[:|\n\r]/.test(name)) add('form.exercise.nameChars');
      else if (taken.has(nameKey(name))) add('form.exercise.nameTaken');
    }),
    kit: z.string().refine(text => text.length <= KIT_MAX, 'form.exercise.kitTooLong'),
    sideSeparately: z.boolean(),
    equipment: z.string(),
    muscle: z.string(),
    level: z.string(),
    mechanic: z.string(),
    aliases: z.string().superRefine((text, ctx) => {
      const add = (message: string) => ctx.addIssue({ code: 'custom', message });
      if (text.split(/[,;]/).some(a => /[|\n]/.test(a))) add('form.exercise.aliasChars');
      else if (addsTakenAlias(text, taken, keptAliases)) add('form.exercise.aliasTaken');
    }),
    description: z.string(),
    cues: z.string(),
    links: z.string().superRefine((text, ctx) => {
      const [first] = parseLinks(text).errors;
      if (first) ctx.addIssue({ code: 'custom', message: first });
    }),
  });
}
