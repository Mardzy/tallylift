// Exercises (#124): add, change, archive and delete exercises in the exercise list, the commands the Exercises
// screen and the AI coach both use.
//
// Every command writes through the store call the Exercises screen makes, after the screen's own pure steps
// (`formFrom` and `validateExercise` in lib/exercise-edit.ts), so it writes byte for byte what the screen does for
// the same change (parity tests in exercises.test.ts). Exercises hold no loads or lengths, so nothing here converts
// units.
//
// Names: an exercise to change is looked up by its log name (id), display name or alias; unknown is `not_found`,
// more than one is `ambiguous`, both with candidates. Nothing is created on the side: only `save_exercise` without
// `exercise` adds one.
import { z } from 'zod';
import { isHiddenOld } from '../exercise-legacy.ts';
import {
  addsTakenAlias,
  EQUIPMENT,
  formFrom,
  emptyForm,
  LEVELS,
  MECHANICS,
  MUSCLES,
  nameKey,
  splitAliases,
  takenNames,
  validateExercise,
  type ExerciseForm,
} from '../exercise-edit.ts';
import type { ExerciseDisplay, ExerciseNames, Logs } from '../types.ts';
import { defineCommand, fail, ok, type CommandFailure, type CommandOutcome, type ReadStore } from './define.ts';
import { resolveName, type NameOption } from './splits.ts';

// ---------- Names ----------

import { splitUses } from '../program.ts';

/** Every listed exercise (archived ones too, so they can be restored) by log name, display name and alias. */
export const exerciseNameOptions = (names: ExerciseNames): NameOption[] =>
  Object.entries(names)
    .filter(([id, e]) => !isHiddenOld(id, e, names))
    .map(([id, e]) => ({ value: id, names: [id, e.name, ...(e.aliases ?? [])] }));

/**
 * The log name (id) of the listed exercise called `name`: an exact log name, display name or alias, in any case.
 * Anything else is `not_found` with the names that contain it, or `ambiguous` with the exercises it names.
 */
export async function resolveExercise(store: Pick<ReadStore, 'readExerciseNames'>, name: string) {
  return resolveName(name, exerciseNameOptions(await store.readExerciseNames()));
}

/** Days whose plan or log names the exercise, counted as the Exercises screen counts them. */
export const daysUsing = (logs: Logs, id: string) =>
  Object.values(logs).filter(l => l.plan.some(p => p.exercise === id) || l.actual.some(a => a.exercise === id)).length;

const invalid = (path: string, code: string): CommandFailure =>
  fail('invalid_input', { issues: [{ path: [path], code }] });

// ---------- Input ----------

const NAME_QUERY = z.string().trim().min(1);
/** What the exercise form accepts as a name (validateExercise): 60 characters at most, no `:`, `|` or line break. */
const EXERCISE_NAME = z
  .string()
  .trim()
  .min(1)
  .max(60)
  .regex(/^[^:|\n\r]+$/);
/** One item of a list the form keeps as text (`pattern`: no line break, and no separator of that list). */
const item = (pattern: RegExp) => z.string().trim().min(1).regex(pattern);

const SAVE_EXERCISE = z.strictObject({
  /** The exercise to change, by any of its names; leave out to add a new one. */
  exercise: NAME_QUERY.optional(),
  name: EXERCISE_NAME.optional(),
  /** Machine, attachment or grip ("Rope", "Neutral grip"); "" for none. */
  kit: z.string().max(60).optional(),
  /** "L/R" when each side is reported separately. */
  side: z.enum(['', 'L/R']).optional(),
  equipment: z.enum(EQUIPMENT).optional(),
  /** The main muscle worked. */
  muscle: z.enum(MUSCLES).optional(),
  level: z.enum(LEVELS).optional(),
  mechanic: z.enum(MECHANICS).optional(),
  /** Other names it goes by; given, replaces them all. */
  aliases: z.array(item(/^[^,;|\n\r]+$/)).optional(),
  description: z.string().optional(),
  /** Form cues, one per item; given, replaces them all. */
  cues: z.array(item(/^[^\n\r]+$/)).optional(),
  /** Given, replaces them all. */
  links: z
    .array(
      z.strictObject({
        title: z
          .string()
          .trim()
          .regex(/^[^|\n\r]*$/)
          .optional(),
        url: z
          .string()
          .trim()
          .regex(/^https:\/\/\S+$/i),
      }),
    )
    .optional(),
});
type SaveInput = z.output<typeof SAVE_EXERCISE>;

/** What a new exercise must say: the form preselects these, but a guess here would file it wrongly. */
const NEEDED_FOR_NEW = ['name', 'equipment', 'muscle', 'mechanic'] as const;

/** The form as the person would leave it: the exercise's current form (or an empty one), with the input typed over. */
function formWith(existing: ExerciseDisplay | undefined, input: SaveInput): ExerciseForm {
  const form = existing ? formFrom(existing) : emptyForm();
  const typed: { [K in keyof ExerciseForm]: ExerciseForm[K] | undefined } = {
    name: input.name,
    kit: input.kit,
    side: input.side,
    equipment: input.equipment,
    muscle: input.muscle,
    level: input.level,
    mechanic: input.mechanic,
    aliases: input.aliases?.join(', '),
    description: input.description,
    cues: input.cues?.join('\n'),
    links: input.links?.map(l => (l.title ? `${l.title} | ${l.url}` : l.url)).join('\n'),
  };
  const given = Object.fromEntries(Object.entries(typed).filter(([, v]) => v !== undefined)) as Partial<ExerciseForm>;
  return { ...form, ...given };
}

/** The edit form's save (src/features/library/exerciseForm.ts): the old name stays searchable as an alias; the id never changes. */
function edited(existing: ExerciseDisplay, value: ExerciseDisplay): ExerciseDisplay {
  const old = existing.name;
  const given = value.aliases ?? [];
  const aliases = value.name !== old && !given.includes(old) ? [...given, old] : given;
  const next = { ...existing, ...value, aliases };
  delete next.description;
  delete next.cues;
  delete next.links;
  return {
    ...next,
    ...(value.description ? { description: value.description } : {}),
    ...(value.cues ? { cues: value.cues } : {}),
    ...(value.links ? { links: value.links } : {}),
  };
}

// ---------- Commands ----------

/**
 * Add an exercise (leave out `exercise`; `name`, `equipment`, `muscle` and `mechanic` are needed), or change one.
 * Left-out fields keep what the exercise has (a new one gets the form's defaults). A rename keeps the log name, so
 * old logs still match, and keeps the old name as an alias.
 */
export const saveExercise = defineCommand({
  name: 'save_exercise',
  input: SAVE_EXERCISE,
  run: async (store, _ctx, input) => {
    const names = await store.readExerciseNames();
    let id: string | null = null;
    if (input.exercise !== undefined) {
      const found = resolveName(input.exercise, exerciseNameOptions(names));
      if (!found.ok) return found;
      id = found.value;
    } else {
      const missing = NEEDED_FOR_NEW.find(k => input[k] === undefined);
      if (missing) return invalid(missing, 'invalid_type');
    }
    const existing = id === null ? undefined : names[id];
    const form = formWith(existing, input);
    // The screen's own check, with the same names taken; the command also says which exercise holds the name.
    const taken = takenNames(names, id, await store.readExerciseAliases());
    const owner = taken.get(nameKey(form.name));
    if (owner !== undefined) return fail('already_exists', { candidates: [owner] });
    const kept = existing?.aliases ?? [];
    if (input.aliases && addsTakenAlias(form.aliases, taken, kept)) {
      const had = new Set(kept.map(nameKey));
      const owners = splitAliases(form.aliases).flatMap(a =>
        had.has(nameKey(a)) ? [] : (taken.get(nameKey(a)) ?? []),
      );
      return fail('already_exists', { candidates: [...new Set(owners)] });
    }
    const { errors, value } = validateExercise(form, taken, kept);
    if (!value) return invalid(Object.keys(errors)[0] ?? 'name', 'invalid_string');
    const key = id ?? value.name;
    await store.saveExercise(key, existing ? edited(existing, value) : { ...value, custom: true });
    return ok({ exercise: key, name: value.name, added: existing === undefined });
  },
});

/** Archive an exercise (hidden from pickers; old logs still show it), or restore it with `archived` false. */
export const archiveExercise = defineCommand({
  name: 'archive_exercise',
  input: z.strictObject({ exercise: NAME_QUERY, archived: z.boolean().optional() }),
  run: async (store, _ctx, input) => {
    const names = await store.readExerciseNames();
    const found = resolveName(input.exercise, exerciseNameOptions(names));
    if (!found.ok) return found;
    const e = names[found.value]!;
    const on = input.archived ?? true;
    // Already so: nothing to write (the screen only offers the other state).
    if ((e.archived ?? false) === on) return ok({ exercise: found.value, archived: on, changed: false });
    await store.saveExercise(found.value, { ...e, archived: on });
    return ok({ exercise: found.value, archived: on, changed: true });
  },
});

/**
 * Delete an exercise from the list. Like the screen, only an exercise made in the app (`custom`) that no day plans
 * or logs and no session of any split, saved ones included, lists (#911) can be deleted: anything else is `invalid_input` (`built_in` or `in_use`); archive it instead.
 */
export const deleteExercise = defineCommand({
  name: 'delete_exercise',
  input: z.strictObject({ exercise: NAME_QUERY }),
  run: async (store, ctx, input): Promise<CommandOutcome<{ exercise: string }>> => {
    const names = await store.readExerciseNames();
    const found = resolveName(input.exercise, exerciseNameOptions(names));
    if (!found.ok) return found;
    if (!names[found.value]!.custom) return invalid('exercise', 'built_in');
    const exercise = names[found.value]!;
    const spellings = [found.value, exercise.name, ...(exercise.aliases ?? [])];
    const programs = [
      (await store.readProgramMd(ctx.athlete)) ?? '',
      ...(await store.listSplits(ctx.athlete)).map(s => s.text),
    ];
    if (daysUsing(await store.readLogs(ctx.athlete), found.value) > 0 || programs.some(p => splitUses(p, spellings)))
      return invalid('exercise', 'in_use');
    await store.removeExercise(found.value);
    return ok({ exercise: found.value });
  },
});

export const EXERCISE_COMMANDS = [saveExercise, archiveExercise, deleteExercise] as const;
