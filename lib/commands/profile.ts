// Bodyweight, measurements and profile details (#122): the commands the Profile screens and the AI coach both use.
//
// Every command changes only the app's block of `athletes/<id>/profile.md` (lib/profile.ts), through the store's
// `updateProfile`, exactly as the Profile screens do. Inputs are in the person's units (kg or lb, cm or inches) and
// are stored as kg and cm with lib/units.ts. There are no range limits on purpose (Paul, 2026-12-20): only a value
// above zero and a date that isn't in the future, as the screens ask.
import { z } from 'zod';
import { MEASURES, parseProfile, setProfile, type MeasureKey, type Measurement, type Profile } from '../profile.ts';
import type { WritableStore } from '../store/fs-store.ts';
import { toCm, toKg, type Units } from '../units.ts';
import type { InputIssue } from './codes.ts';
import type { CommandFailure, CommandContext, CommandOutcome } from './define.ts';
import { defineCommand, fail, ok } from './define.ts';

const MEASURE_KEYS = MEASURES.map(m => m.key) as [MeasureKey, ...MeasureKey[]];

const date = z.iso.date();
const amount = z.number().positive();
const entryKind = z.enum(['bodyweight', 'measurements']);
/** Measurements by name, as a list (a tool schema can't have open keys); each name at most once. */
const measureValues = z
  .array(z.strictObject({ name: z.enum(MEASURE_KEYS), value: amount }))
  .min(1)
  .refine(values => new Set(values.map(v => v.name)).size === values.length, { error: 'duplicate' });
type MeasureValues = z.output<typeof measureValues>;

/** Thrown inside `updateProfile`'s change, before anything is written, when the edit no longer applies. */
class StaleProfile extends Error {}

type Edit<T> = { ok: true; next: Profile; value: T } | CommandFailure;

/** A date after today: the screens refuse it, so the commands do too. */
const futureDate = (path: string): CommandFailure =>
  fail('invalid_input', { issues: [{ path: [path], code: 'too_big' }] });
const entryPath = (ctx: CommandContext) => `athletes/${ctx.athlete}/profile.md`;

/**
 * Read the profile, apply `edit`, and write it back through `updateProfile` as the screens do. A failure writes
 * nothing. If the file changed between the read and the write so that `edit` no longer applies, it is `stale`.
 */
async function changeProfile<T>(
  store: WritableStore,
  ctx: CommandContext,
  edit: (profile: Profile) => Edit<T>,
): Promise<CommandOutcome<T>> {
  const first = edit(parseProfile(await store.readProfileMd(ctx.athlete)));
  if (!first.ok) return first;
  const changed = (current: string | null) => {
    const again = edit(parseProfile(current));
    if (!again.ok) throw new StaleProfile();
    return setProfile(current, again.next);
  };
  try {
    await store.updateProfile(ctx.athlete, changed);
  } catch (error) {
    if (error instanceof StaleProfile) return fail('stale', { path: entryPath(ctx) });
    throw error;
  }
  return ok(first.value);
}

/** Typed measurements -> cm, merged over `base` (a day's existing entry, or just its date). */
function withMeasures(base: Measurement, values: MeasureValues, units: Units): Measurement {
  const out: Measurement = { ...base };
  for (const { name, value } of values) out[name] = toCm(value, units);
  return out;
}

export const addBodyweight = defineCommand({
  name: 'add_bodyweight',
  input: z.strictObject({ date, value: amount }),
  run: async (store, ctx, input) => {
    if (input.date > ctx.today) return futureDate('date');
    const entry = { date: input.date, kg: toKg(input.value, ctx.units) };
    return changeProfile(store, ctx, p =>
      p.weights.some(w => w.date === input.date)
        ? fail('already_exists', { path: entryPath(ctx) })
        : { ok: true, next: { ...p, weights: [...p.weights, entry] }, value: entry },
    );
  },
});

export const addMeasurement = defineCommand({
  name: 'add_measurement',
  input: z.strictObject({ date, values: measureValues }),
  run: async (store, ctx, input) => {
    if (input.date > ctx.today) return futureDate('date');
    const entry = withMeasures({ date: input.date }, input.values, ctx.units);
    return changeProfile(store, ctx, p =>
      p.measurements.some(m => m.date === input.date)
        ? fail('already_exists', { path: entryPath(ctx) })
        : { ok: true, next: { ...p, measurements: [...p.measurements, entry] }, value: entry },
    );
  },
});

const goal = z
  .string()
  .trim()
  .min(1)
  .max(200)
  .regex(/^[^\r\n]*$/);

export const editProfile = defineCommand({
  name: 'edit_profile',
  input: z.strictObject({
    /** null clears it. */
    birthDate: date.nullable().optional(),
    /** cm, or total inches in imperial; null clears it. */
    height: amount.nullable().optional(),
    /** Replaces every goal; [] clears them. */
    goals: z.array(goal).optional(),
  }),
  run: async (store, ctx, input) => {
    const { birthDate, height, goals } = input;
    if (birthDate === undefined && height === undefined && goals === undefined) {
      return fail('invalid_input', { issues: [{ path: [], code: 'too_small' }] });
    }
    if (birthDate && birthDate > ctx.today) return futureDate('birthDate');
    const fields: Partial<Pick<Profile, 'birthDate' | 'heightCm' | 'goals'>> = {};
    if (birthDate !== undefined) fields.birthDate = birthDate;
    if (height !== undefined) fields.heightCm = height === null ? null : toCm(height, ctx.units);
    if (goals !== undefined) fields.goals = goals;
    return changeProfile(store, ctx, p => ({ ok: true, next: { ...p, ...fields }, value: fields }));
  },
});

/** edit_entry takes `value` for a bodyweight and `values` for measurements: the one it needs, and not the other. */
function entryFieldIssue(
  kind: z.output<typeof entryKind>,
  given: { value: boolean; values: boolean },
): InputIssue | null {
  const [needed, other] = kind === 'bodyweight' ? (['value', 'values'] as const) : (['values', 'value'] as const);
  if (!given[needed]) return { path: [needed], code: 'invalid_type' };
  if (given[other]) return { path: [], code: 'unrecognized_keys', keys: [other] };
  return null;
}

export const editEntry = defineCommand({
  name: 'edit_entry',
  input: z.strictObject({
    kind: entryKind,
    date,
    /** The new bodyweight, for kind `bodyweight`. */
    value: amount.optional(),
    /** The measurements to change, for kind `measurements`; the others stay. */
    values: measureValues.optional(),
  }),
  run: async (store, ctx, input) => {
    const { kind, value, values } = input;
    const issue = entryFieldIssue(kind, { value: value !== undefined, values: values !== undefined });
    if (issue) return fail('invalid_input', { issues: [issue] });
    const missing = fail('not_found', { path: entryPath(ctx) });
    return changeProfile(store, ctx, (p): Edit<unknown> => {
      if (kind === 'bodyweight') {
        if (!p.weights.some(w => w.date === input.date)) return missing;
        const weighIn = { date: input.date, kg: toKg(value!, ctx.units) };
        return {
          ok: true,
          next: { ...p, weights: p.weights.map(w => (w.date === input.date ? weighIn : w)) },
          value: weighIn,
        };
      }
      const old = p.measurements.find(m => m.date === input.date);
      if (!old) return missing;
      const entry = withMeasures(old, values!, ctx.units);
      const measurements = p.measurements.map(m => (m.date === input.date ? entry : m));
      return { ok: true, next: { ...p, measurements }, value: entry };
    });
  },
});

export const deleteEntry = defineCommand({
  name: 'delete_entry',
  input: z.strictObject({ kind: entryKind, date }),
  run: async (store, ctx, input) => {
    const missing = fail('not_found', { path: entryPath(ctx) });
    return changeProfile(store, ctx, (p): Edit<{ kind: string; date: string }> => {
      const value = { kind: input.kind, date: input.date };
      if (input.kind === 'bodyweight') {
        if (!p.weights.some(w => w.date === input.date)) return missing;
        return { ok: true, next: { ...p, weights: p.weights.filter(w => w.date !== input.date) }, value };
      }
      if (!p.measurements.some(m => m.date === input.date)) return missing;
      return { ok: true, next: { ...p, measurements: p.measurements.filter(m => m.date !== input.date) }, value };
    });
  },
});

export const PROFILE_COMMANDS = [addBodyweight, addMeasurement, editProfile, editEntry, deleteEntry];
