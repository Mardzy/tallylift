import { emptyForm, formFrom, type ExerciseForm } from '../../../lib/exercise-edit';
import type { ExerciseDisplay } from '../../../lib/types';

/** What the form holds. Like the library's `ExerciseForm`, but "report each side" is a switch, so a boolean. */
export type ExerciseFormValues = Omit<ExerciseForm, 'side'> & { sideSeparately: boolean };

export const SIDE_SEPARATE = 'L/R';

export function valuesFromExerciseForm({ side, ...rest }: ExerciseForm): ExerciseFormValues {
  return { ...rest, sideSeparately: side === SIDE_SEPARATE };
}

export function exerciseFormFrom({ sideSeparately, ...rest }: ExerciseFormValues): ExerciseForm {
  return { ...rest, side: sideSeparately ? SIDE_SEPARATE : '' };
}

/** The values the form starts with: the exercise being edited, or a blank one. */
export function startValues(existing: ExerciseDisplay | undefined): ExerciseFormValues {
  return valuesFromExerciseForm(existing ? formFrom(existing) : emptyForm());
}

/**
 * What to write for a validated form. A new exercise is custom. An edited one keeps every field the form doesn't
 * hold, drops description, cues and links when they were cleared, and when renamed keeps the old name searchable as
 * an alias (log names, the ids, never change).
 */
export function exerciseToSave(existing: ExerciseDisplay | undefined, value: ExerciseDisplay): ExerciseDisplay {
  if (!existing) return { ...value, custom: true };
  const given = value.aliases ?? [];
  const aliases = value.name !== existing.name && !given.includes(existing.name) ? [...given, existing.name] : given;
  const { description: _description, cues: _cues, links: _links, ...kept } = existing;
  return {
    ...kept,
    ...value,
    aliases,
    ...(value.description ? { description: value.description } : {}),
    ...(value.cues ? { cues: value.cues } : {}),
    ...(value.links ? { links: value.links } : {}),
  };
}
