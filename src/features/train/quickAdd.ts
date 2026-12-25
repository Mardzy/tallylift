// Pure helpers for Quick add: which exercises it offers and which one it starts on.
import type { ExerciseNames } from '../../../lib/types';
import { formMessage } from '../../shared/forms';
import { strings } from './strings';

export interface ExerciseOption {
  id: string;
  name: string;
}

/**
 * The exercises that are not archived, by name. Exercises that share a name (the same lift on two kits) get their kit
 * after it, or their id when the kit does not tell them apart, so the picker never lists one name twice.
 */
export function exerciseOptions(names: ExerciseNames): ExerciseOption[] {
  const live = Object.entries(names)
    .filter(([, e]) => !e.archived)
    .map(([id, e]) => ({ id, name: e.name ?? id, kit: e.kit }));
  const tally = (label: (o: (typeof live)[number]) => string) => {
    const count = new Map<string, number>();
    for (const o of live) count.set(label(o), (count.get(label(o)) ?? 0) + 1);
    return count;
  };
  // Grouped the way the chat resolver reads names: trimmed and lower case.
  const key = (o: (typeof live)[number]) => o.name.trim().toLowerCase();
  const sameName = tally(key);
  const withKit = (o: (typeof live)[number]) =>
    (sameName.get(key(o)) ?? 0) > 1 && o.kit ? strings.exerciseVariant({ name: o.name, variant: o.kit }) : o.name;
  const sameKit = tally(o => withKit(o).trim().toLowerCase());
  return live
    .map(o => ({
      id: o.id,
      name:
        (sameKit.get(withKit(o).trim().toLowerCase()) ?? 0) > 1
          ? strings.exerciseVariant({ name: o.name, variant: o.id })
          : withKit(o),
    }))
    .sort((a, b) => a.name.localeCompare(b.name));
}

/** The planned exercise when it is offered, else the first option, else nothing. */
export function startExercise(options: readonly ExerciseOption[], planned: string | undefined): string {
  return options.find(o => o.id === planned)?.id ?? options[0]?.id ?? '';
}

/** A day typed or picked in the form: yyyy-mm-dd. */
export const isDay = (value: string): boolean => /^\d{4}-\d{2}-\d{2}$/.test(value);

/** Why Save set is off for the day or the exercise, in words for the field; absent when that field is fine. */
export function fieldProblems(args: {
  day: string;
  today: string;
  options: readonly ExerciseOption[];
  exercise: string;
}) {
  const { day, today, options, exercise } = args;
  return {
    dayError: isDay(day) && day > today ? formMessage('form.date.future') : undefined,
    exerciseError:
      options.length > 0 && !options.some(o => o.id === exercise)
        ? formMessage('form.slot.exerciseRequired')
        : undefined,
  };
}
