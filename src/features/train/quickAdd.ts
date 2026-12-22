// Pure helpers for Quick add: which exercises it offers and which one it starts on.
import type { ExerciseNames } from '../../../lib/types';

export interface ExerciseOption {
  id: string;
  name: string;
}

/** The exercises that are not archived, by name. */
export function exerciseOptions(names: ExerciseNames): ExerciseOption[] {
  return Object.entries(names)
    .filter(([, e]) => !e.archived)
    .map(([id, e]) => ({ id, name: e.name ?? id }))
    .sort((a, b) => a.name.localeCompare(b.name));
}

/** The planned exercise when it is offered, else the first option, else nothing. */
export function startExercise(options: readonly ExerciseOption[], planned: string | undefined): string {
  return options.find(o => o.id === planned)?.id ?? options[0]?.id ?? '';
}

/** A day typed or picked in the form: yyyy-mm-dd. */
export const isDay = (value: string): boolean => /^\d{4}-\d{2}-\d{2}$/.test(value);
