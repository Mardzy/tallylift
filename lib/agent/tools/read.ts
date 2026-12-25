// The AI coach's read tools (#125): how it looks things up. Read tools never write and run without confirmation.
//
// - Each takes a strict zod input, like the commands (#119), so the model's call is checked before anything runs.
// - Values come back in the person's units and labelled (`{ load: 80, unit: "kg" }`), in the shapes the screens use
//   (lib/types.ts, lib/session.ts) with only the fields the model needs.
// - Every list is capped (DEFAULT_LIMIT unless the call asks for fewer or more, up to MAX_LIMIT) and says `more`
//   when it left something out, so no result grows with years of history.
// Results are data and codes, never sentences (Code rule 3). Descriptions are for the model only.
import { z } from 'zod';
import { firstWithSetsLeft, resolveName as resolveExercise } from '../../commands/sets.ts';
import { resolveName, type NameOption } from '../../commands/splits.ts';
import {
  defineCommand,
  fail,
  parseInput,
  toToolSchema,
  type Command,
  type CommandContext,
  type CommandInput,
  type FailureDetail,
  type ReadStore,
} from '../../commands/index.ts';
import { activeDates, isComplete, nextUp, planNext } from '../../active.ts';
import { ageOn } from '../../dates.ts';
import { parseLog } from '../../parse-log.ts';
import { MEASURES, parseProfile } from '../../profile.ts';
import { parseProgram, type Program } from '../../program.ts';
import type { ExerciseLine, LogSet, Logs, ParsedLog } from '../../types.ts';
import { fromCm, fromKg, heightUnit, weightUnit, type Units } from '../../units.ts';
import { CRASHED, type ToolDefinition, type ToolFailureCode } from './write.ts';

/** Entries a list returns when the call doesn't say. */
export const DEFAULT_LIMIT = 20;
/** The most entries a call may ask for. */
export const MAX_LIMIT = 50;
/** Characters of a review's stats report kept; the rest is cut (`reportCut`). */
export const REPORT_CHARS = 3000;

export type ReadOutcome =
  { status: 'read'; value: unknown } | { status: 'failed'; code: ToolFailureCode; detail?: FailureDetail };

type RunResult = { ok: true; value: unknown } | { ok: false; code: ToolFailureCode; detail?: FailureDetail };

export interface ReadTool<S extends CommandInput = CommandInput> {
  /** Runs at once, with no confirmation; write tools are `apply` or `confirm`. Tells the two kinds apart. */
  readonly tier: 'read';
  readonly destructive: false;
  readonly definition: ToolDefinition;
  /** The name and input in a command's shape, for the commands' schema and parsing helpers. It never runs. */
  readonly schema: Command<S>;
  run(store: ReadStore, ctx: CommandContext, input: z.output<S>): Promise<RunResult>;
}

/** A read tool. Its JSON schema comes from `input` the way a command's does, so it is strict. */
export function readTool<S extends CommandInput>(
  name: string,
  description: string,
  input: S,
  run: ReadTool<S>['run'],
): ReadTool<S> {
  const schema = defineCommand<S, never>({ name, input, run: () => Promise.reject(new Error(`${name} only reads`)) });
  const { input_schema } = toToolSchema(schema);
  return {
    tier: 'read',
    destructive: false,
    definition: { name, description, input_schema, strict: true },
    schema,
    run,
  };
}

export const isReadTool = (tool: { tier: string }): tool is ReadTool => tool.tier === 'read';

/** Run one read tool call from the model: `invalid_input` for a bad call, `crashed` if reading throws. */
export async function callRead(
  tool: ReadTool,
  store: ReadStore,
  ctx: CommandContext,
  raw: unknown,
): Promise<ReadOutcome> {
  const parsed = parseInput(tool.schema, raw);
  if (!parsed.ok) return { status: 'failed', code: parsed.code, ...(parsed.detail && { detail: parsed.detail }) };
  try {
    const result = await tool.run(store, ctx, parsed.input);
    if (result.ok) return { status: 'read', value: result.value };
    return { status: 'failed', code: result.code, ...(result.detail && { detail: result.detail }) };
  } catch {
    return { status: 'failed', code: CRASHED };
  }
}

const found = (value: unknown): RunResult => ({ ok: true, value });

// ---------- Shapes ----------

/** A set in the person's units. `bodyweight`: the load is what is added (+) or taken off (-); none is plain BW. */
export interface SetOut {
  load?: number;
  /** A planned load range ("60-65"), both ends converted. */
  loadRange?: [number, number];
  /** A load that isn't a number or a range, as written, with no unit since it can't be converted. */
  loadText?: string;
  unit?: 'kg' | 'lb';
  bodyweight?: true;
  /** A number, or the planned text ("8+", "AMRAP", "8-12"). */
  reps: number | string;
}

const NUMBER = /^\d+(?:\.\d+)?$/;
const RANGE = /^(\d+(?:\.\d+)?)\s*[-–]\s*(\d+(?:\.\d+)?)$/;
const BODYWEIGHT = /^BW(?:\s*([+-])\s*(\d+(?:\.\d+)?))?$/i;

/** A logged or planned set ("62.5"/"9+", "BW+10"/"8") as the model reads it, converted from kg. */
export function setOut(set: LogSet, units: Units): SetOut {
  const reps = NUMBER.test(set.reps) ? Number(set.reps) : set.reps;
  const load = set.load.trim();
  const unit: 'kg' | 'lb' = units === 'metric' ? 'kg' : 'lb';
  const bw = load.match(BODYWEIGHT);
  if (bw) {
    if (!bw[2]) return { bodyweight: true, reps };
    const kg = Number(bw[2]) * (bw[1] === '-' ? -1 : 1);
    return { bodyweight: true, load: fromKg(kg, units), unit, reps };
  }
  if (NUMBER.test(load)) return { load: fromKg(Number(load), units), unit, reps };
  const range = load.match(RANGE);
  if (range) return { loadRange: [fromKg(Number(range[1]), units), fromKg(Number(range[2]), units)], unit, reps };
  return { loadText: load, reps };
}

export interface ExerciseOut {
  exercise: string;
  planned: SetOut[];
  done: SetOut[];
}

/** An exercise's sets across every line it is on (a day can list one exercise twice). */
const setsOf = (lines: ExerciseLine[], exercise: string): LogSet[] =>
  lines.filter(l => l.exercise === exercise).flatMap(l => l.sets);

/** A day's exercises, plan order first and then anything done that wasn't planned. */
export function dayOut(date: string, log: ParsedLog, units: Units) {
  const names = [...new Set([...log.plan, ...log.actual].map(l => l.exercise))];
  const exercises: ExerciseOut[] = names.map(exercise => ({
    exercise,
    planned: setsOf(log.plan, exercise).map(s => setOut(s, units)),
    done: setsOf(log.actual, exercise).map(s => setOut(s, units)),
  }));
  return { date, session: log.session, status: log.status, complete: isComplete(log), exercises };
}

/** The newest `limit` of `items` (already newest first), and whether any were left out. */
const capped = <T>(items: T[], limit: number) => ({ items: items.slice(0, limit), more: items.length > limit });

const LIMIT = z.number().int().min(1).max(MAX_LIMIT).optional();
const DATE = z.iso.date();

// ---------- Days ----------

/** The day Today shows: today's own, else the newest planned day still unfinished; null when there is none. */
function activeDay(logs: Logs, today: string, hour?: number): string | null {
  if (logs[today]) return today;
  const newest = activeDates(logs, today, hour).at(-1);
  return newest && !isComplete(logs[newest]) ? newest : null;
}

const hasSets = (log: ParsedLog) => log.actual.some(a => a.sets.length > 0);

/** Why there's no session to suggest: a day is active, there's no split, it's paused or ended, or it's empty. */
function whyNoSuggestion(logs: Logs, programMd: string | null, today: string, hour?: number) {
  if (activeDay(logs, today, hour)) return 'day_active';
  if (!programMd) return 'no_split';
  return parseProgram(programMd).status !== 'active' ? 'split_not_active' : 'no_sessions';
}

/** The split's next session as Train's Start would plan it (not written), or why there is none. */
async function suggestion(store: ReadStore, ctx: CommandContext) {
  const logs = await store.readLogs(ctx.athlete);
  const programMd = await store.readProgramMd(ctx.athlete);
  const plan = planNext(logs, programMd, ctx.today, ctx.hour);
  if (!plan) return { suggestion: null, reason: whyNoSuggestion(logs, programMd, ctx.today, ctx.hour) };
  return { suggestion: dayOut(plan.date, parseLog(plan.text), ctx.units) };
}

export const getToday = readTool(
  'get_today',
  "What today's workout is. state: in_progress (sets logged, some left), planned (nothing logged yet), done, " +
    'next (no workout yet: `suggestion` is the session the split has due, not started; start_session starts it) or ' +
    "none (`reason`). `current` is the first exercise with sets left: a set logged with no exercise named goes there. Use it before logging, since the chat can't see the screen.",
  z.strictObject({}),
  async (store, ctx) => {
    const logs = await store.readLogs(ctx.athlete);
    const date = activeDay(logs, ctx.today, ctx.hour);
    const log = date ? logs[date] : undefined;
    if (!date || !log) {
      const next = await suggestion(store, ctx);
      return found(next.suggestion ? { state: 'next', ...next } : { state: 'none', reason: next.reason });
    }
    const state = isComplete(log) ? 'done' : hasSets(log) ? 'in_progress' : 'planned';
    return found({ state, current: firstWithSetsLeft(log), day: dayOut(date, log, ctx.units) });
  },
);

export const getDay = readTool(
  'get_day',
  'One day: its session, status, and per exercise the planned and the logged sets, in order (set 1 first).',
  z.strictObject({ date: DATE }),
  async (store, ctx, { date }) => {
    const logs = await store.readLogs(ctx.athlete);
    const log = Object.hasOwn(logs, date) ? logs[date] : undefined;
    return log ? found(dayOut(date, log, ctx.units)) : fail('not_found');
  },
);

export const listDays = readTool(
  'list_days',
  `Days with a log, newest first, between from and to (yyyy-mm-dd, both included, either left out for no bound): date, session, status, exercises and sets logged. At most limit (default ${DEFAULT_LIMIT}); more: true means older days were left out. Use get_day for a day's sets.`,
  z.strictObject({ from: DATE.optional(), to: DATE.optional(), limit: LIMIT }),
  async (store, ctx, { from, to, limit }) => {
    const logs = await store.readLogs(ctx.athlete);
    const dates = Object.keys(logs)
      .filter(d => (!from || d >= from) && (!to || d <= to))
      .sort()
      .reverse();
    const { items, more } = capped(dates, limit ?? DEFAULT_LIMIT);
    const days = items.map(date => {
      const log = logs[date]!;
      const exercises = [...new Set([...log.plan, ...log.actual].map(l => l.exercise))];
      const sets = log.actual.reduce((n, a) => n + a.sets.length, 0);
      return { date, session: log.session, status: log.status, complete: isComplete(log), exercises, sets };
    });
    return found({ days, more });
  },
);

export const suggestNextSession = readTool(
  'suggest_next_session',
  "The session the split has due next, planned with the last weights as Train's Start would plan it. Nothing is written: start_session starts it. suggestion is null with a reason: day_active (a workout is already on), no_split, split_not_active (paused or ended) or no_sessions.",
  z.strictObject({}),
  async (store, ctx) => found(await suggestion(store, ctx)),
);

// ---------- Exercises ----------

/** Every exercise the data folder knows, by every spelling (list, aliases, split, logs) → its log name. */
async function knownExercises(store: ReadStore, athlete: string, logs: Logs): Promise<Map<string, string>> {
  const known = new Map<string, string>();
  const add = (spelling: string, name: string) => {
    const key = spelling.trim().replace(/\s+/g, ' ').toLowerCase();
    if (key && !known.has(key)) known.set(key, name);
  };
  for (const [id, e] of Object.entries(await store.readExerciseNames())) {
    for (const spelling of [id, e.name, ...(e.aliases ?? [])]) add(spelling, id);
  }
  const programMd = await store.readProgramMd(athlete);
  for (const s of programMd ? parseProgram(programMd).sessions : []) {
    for (const slot of s.sections.flatMap(x => x.slots)) add(slot.exercise, slot.exercise);
  }
  for (const log of Object.values(logs)) for (const l of [...log.plan, ...log.actual]) add(l.exercise, l.exercise);
  return known;
}

export const exerciseHistory = readTool(
  'exercise_history',
  `Every day an exercise was logged, newest first, with its sets in order. The exercise is any of its names or aliases; on not_found or ambiguous, pick from detail.candidates or ask. At most limit days (default ${DEFAULT_LIMIT}); more: true means older ones were left out.`,
  z.strictObject({ exercise: z.string().trim().min(1), limit: LIMIT }),
  async (store, ctx, input) => {
    const logs = await store.readLogs(ctx.athlete);
    const name = resolveExercise(input.exercise, await knownExercises(store, ctx.athlete, logs));
    if (!name.ok) return name;
    // readLogs already files a line written under an alias (exercises.md) under the exercise's own name.
    const dates = Object.keys(logs)
      .filter(d => setsOf(logs[d]!.actual, name.name).length > 0)
      .sort()
      .reverse();
    const { items, more } = capped(dates, input.limit ?? DEFAULT_LIMIT);
    const days = items.map(date => ({
      date,
      session: logs[date]!.session,
      sets: setsOf(logs[date]!.actual, name.name).map(s => setOut(s, ctx.units)),
    }));
    return found({ exercise: name.name, days, more });
  },
);

export const searchExercises = readTool(
  'search_exercises',
  `Find exercises whose name, alias, kit, equipment or muscles contain every word of query. exercise is the name to log under. At most limit (default ${DEFAULT_LIMIT}); more: true means there are more matches, so narrow the query.`,
  z.strictObject({ query: z.string().trim().min(1), limit: LIMIT }),
  async (store, ctx, input) => {
    const names = await store.readExerciseNames();
    const logs = await store.readLogs(ctx.athlete);
    const listed = Object.entries(names).map(([exercise, e]) => ({
      exercise,
      name: e.name,
      ...(e.kit && { kit: e.kit }),
      ...(e.aliases?.length && { aliases: e.aliases }),
      ...(e.equipment && { equipment: e.equipment }),
      ...(e.primaryMuscles?.length && { muscles: e.primaryMuscles }),
      ...(e.archived && { archived: true }),
    }));
    const known = new Set(listed.map(e => e.exercise));
    const used = [...new Set((await knownExercises(store, ctx.athlete, logs)).values())]
      .filter(n => !known.has(n))
      .map(exercise => ({ exercise, name: exercise }));
    const words = input.query.toLowerCase().split(/\s+/);
    const text = (e: object) =>
      Object.values(e)
        .flat()
        .filter(v => typeof v === 'string')
        .join(' ')
        .toLowerCase();
    const hits = [...listed, ...used].filter(e => words.every(w => text(e).includes(w)));
    const { items, more } = capped(hits, input.limit ?? DEFAULT_LIMIT);
    return found({ exercises: items, more });
  },
);

// ---------- Splits ----------

/** program.md stands for the active split. */
const ACTIVE = 'program.md';

async function splits(store: ReadStore, athlete: string) {
  const active = await store.readProgramMd(athlete);
  const saved = await store.listSplits(athlete);
  return [...(active === null ? [] : [{ file: ACTIVE, text: active }]), ...saved].map(s => ({
    file: s.file,
    program: parseProgram(s.text),
  }));
}

const splitOptions = (all: { file: string; program: Program }[]): NameOption[] =>
  all.map(s => ({ value: s.file, names: [s.file, s.file.replace(/\.md$/, ''), s.program.title] }));

function splitOut(file: string, program: Program, logs: Logs) {
  const sessions = program.sessions.map(s => ({
    name: s.name,
    ...(s.description && { description: s.description }),
    exercises: s.sections.flatMap(section =>
      section.slots.map(k => ({
        exercise: k.exercise,
        ...(section.name && { section: section.name }),
        sets: k.sets,
        ...(k.rpe && { rpe: k.rpe }),
        ...(k.notes && { notes: k.notes }),
      })),
    ),
  }));
  const active = file === ACTIVE;
  const next = active && program.status === 'active' ? (nextUp(program, logs)?.name ?? null) : null;
  return {
    split: file,
    title: program.title,
    status: program.status,
    active,
    rotation: program.rotation,
    nextUp: next,
    sessions,
  };
}

export const getSplit = readTool(
  'get_split',
  'A split: its sessions and their exercises (sets is the target text, e.g. "3 x 6–10"), its rotation and, for the active split, the session next up. Left out, split is the active one; otherwise a title or file from list_splits.',
  z.strictObject({ split: z.string().trim().min(1).optional() }),
  async (store, ctx, input) => {
    const all = await splits(store, ctx.athlete);
    const file = input.split ? resolveName(input.split, splitOptions(all)) : { ok: true as const, value: ACTIVE };
    if (!file.ok) return file;
    const split = all.find(s => s.file === file.value);
    if (!split) return fail('not_found', { candidates: all.map(s => s.file) });
    return found(splitOut(split.file, split.program, await store.readLogs(ctx.athlete)));
  },
);

export const listSplits = readTool(
  'list_splits',
  `Every split: the active one (split "program.md") and the saved ones, with title, status and session names. At most limit (default ${DEFAULT_LIMIT}); more: true means there are more.`,
  z.strictObject({ limit: LIMIT }),
  async (store, ctx, input) => {
    const all = capped(await splits(store, ctx.athlete), input.limit ?? DEFAULT_LIMIT);
    return found({
      splits: all.items.map(({ file, program }) => ({
        split: file,
        title: program.title,
        status: program.status,
        active: file === ACTIVE,
        sessions: program.sessions.map(s => s.name),
      })),
      more: all.more,
    });
  },
);

// ---------- Profile and reviews ----------

export const getProfile = readTool(
  'get_profile',
  `The profile: age, birth date, height, goals, and bodyweight and measurements entries (newest first, at most limit each, default ${DEFAULT_LIMIT}; more: true means older ones were left out). Measurements are by name; a day can hold only some.`,
  z.strictObject({ limit: LIMIT }),
  async (store, ctx, input) => {
    const p = parseProfile(await store.readProfileMd(ctx.athlete));
    const limit = input.limit ?? DEFAULT_LIMIT;
    const unit = { weight: weightUnit(ctx.units), length: heightUnit(ctx.units) };
    const weights = capped(p.weights, limit);
    const measurements = capped(p.measurements, limit);
    return found({
      age: p.birthDate ? ageOn(p.birthDate, ctx.today) : p.age,
      birthDate: p.birthDate,
      height: p.heightCm === null ? null : { value: fromCm(p.heightCm, ctx.units), unit: unit.length },
      goals: p.goals,
      bodyweight: {
        entries: weights.items.map(w => ({ date: w.date, value: fromKg(w.kg, ctx.units), unit: unit.weight })),
        more: weights.more,
      },
      measurements: {
        unit: unit.length,
        entries: measurements.items.map(m => ({
          date: m.date,
          values: MEASURES.filter(k => m[k.key] !== undefined).map(k => ({
            name: k.key,
            value: fromCm(m[k.key]!, ctx.units),
          })),
        })),
        more: measurements.more,
      },
    });
  },
);

export const getReview = readTool(
  'get_review',
  `A weekly review written by the coach plugin: its period, analysis, proposals with what was decided, and the stats report (cut to ${REPORT_CHARS} characters, reportCut: true when cut). Left out, id is the newest. reviews lists the ids, newest first (reviewsMore: true when older ones are left out); analysis and proposals are capped too (analysisMore, proposalsMore).`,
  z.strictObject({ id: z.string().trim().min(1).optional() }),
  async (store, ctx, input) => {
    const reviews = await store.readReviews(ctx.athlete);
    const ids = Object.keys(reviews).sort().reverse();
    const id = input.id ?? ids[0];
    // Own keys only: an id like "__proto__" or "constructor" must not find what every object inherits.
    const review = id !== undefined && Object.hasOwn(reviews, id) ? reviews[id] : undefined;
    if (!review) return fail('not_found', { candidates: ids.slice(0, DEFAULT_LIMIT) });
    const listed = capped(ids, DEFAULT_LIMIT);
    const analysis = capped(
      review.analysis.map(a => a.text),
      MAX_LIMIT,
    );
    const proposals = capped(review.proposals, MAX_LIMIT);
    return found({
      id,
      from: review.from,
      to: review.to,
      mock: review.mock,
      analysis: analysis.items,
      analysisMore: analysis.more,
      proposals: proposals.items,
      proposalsMore: proposals.more,
      report: review.report.slice(0, REPORT_CHARS),
      reportCut: review.report.length > REPORT_CHARS,
      reviews: listed.items,
      reviewsMore: listed.more,
    });
  },
);

/** The read tools, in the order the model sees them. */
export const READ_TOOLS: ReadTool[] = [
  getToday,
  getDay,
  listDays,
  exerciseHistory,
  searchExercises,
  getSplit,
  listSplits,
  getProfile,
  getReview,
  suggestNextSession,
];
