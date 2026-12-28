// The markdown-files store, over any file system (Node, Tauri, memory).
//
//   <root>/.coach.json                    default athlete
//   <root>/athletes/<id>/log/<date>.md     one log per day
//   <root>/athletes/<id>/reviews/<id>.md   reviews (optional)
//   <root>/exercises.md                    exercise aliases (optional)
//
// Same layout as the coach plugin's data folder, so a folder works in both. The store only talks
// to `DataFs`, so a cloud folder or GitHub store can be added later without touching the app.
import {
  addActivityToLog,
  planOntoActivities,
  planOverCardio,
  removeActivityFromLog,
  type Activity,
  type ActivityInput,
} from '../cardio.ts';
import {
  addSetToLog,
  noteAt,
  setNoteInLog,
  addWarmupToLog,
  holdsDay,
  hasPlan,
  isEmptyDay,
  removePlanFromLog,
  renameLogSession,
  setAt,
  setPlanDate,
  swapPlan,
  updateSetInLog,
  type SetChange,
  type SetSection,
} from '../log-set.ts';
import { withCoachName } from '../coach-table.ts';
import { coachEntries, withLegacyNames } from '../exercise-legacy.ts';
import { applyAliases, parseAliases, parseCoachRows, parseLog } from '../parse-log.ts';
import { parseReview } from '../parse-review.ts';
import { NEW_PROGRAM, parseProgram, setMetaLine, setSplitInfo, type SplitStatus } from '../program.ts';
import { removeExerciseRow, upsertExerciseRow } from '../exercise-edit.ts';
import {
  editDayPlan,
  editDaySuperset,
  type PlanEditRefusal,
  type PlanExerciseEdit,
  type SupersetChange,
} from '../plan-edit.ts';
import type { ExerciseDisplay, ExerciseNames, Logs, Reviews } from '../types.ts';
import type { TrainingStore } from './types.ts';

/** Paths are relative to the data folder and use "/". */
export interface DataFs {
  readText(path: string): Promise<string>;
  writeText(path: string, text: string): Promise<void>;
  /** File names in a folder; [] when the folder does not exist. */
  list(dir: string): Promise<string[]>;
  exists(path: string): Promise<boolean>;
  /** Names of the sub-folders in a folder; [] when it does not exist. (`list` is files only on a real disk.) */
  listDirs(dir: string): Promise<string[]>;
  /** Create a folder and its parents. */
  mkdirp(dir: string): Promise<void>;
  /** Delete a file (no error when it is already gone). */
  remove(path: string): Promise<void>;
}

export interface WritableStore extends TrainingStore {
  /** Every other spelling logged lines resolve (exercises.md and old names), lower-cased, → the log name. */
  readExerciseAliases(): Promise<Map<string, string>>;
  /** Append one set to a day's `## Actual`, creating the day's log if needed. Returns the new file text. */
  appendSet(athlete: string, date: string, exercise: string, load: string, reps: string): Promise<string>;
  /**
   * Change (or, with `change` null, delete) the Nth logged set of an exercise. Returns the new file text
   * ("" when the day was left with nothing in it and its file was removed).
   * `expected` is the set the page showed at that index: when the file has something else there, nothing is
   * written and StaleLogError is thrown. Pass it whenever the page knows it.
   */
  updateSet(
    athlete: string,
    date: string,
    exercise: string,
    index: number,
    change: SetChange | null,
    expected?: SetChange,
  ): Promise<string>;
  /**
   * Append one warm-up set to a day's `## Warmup` (#971). `status:` stays, and nothing counts it. Returns the new
   * file text.
   */
  appendWarmup(athlete: string, date: string, exercise: string, load: string, reps: string): Promise<string>;
  /** `updateSet` for the Nth warm-up set; `expected` works the same way. */
  updateWarmup(
    athlete: string,
    date: string,
    exercise: string,
    index: number,
    change: SetChange | null,
    expected?: SetChange,
  ): Promise<string>;
  /**
   * Write the note on a logged exercise (`set` null) or on its Nth set; "" removes it. `expected` is the note the
   * page showed there: when the file has another one, nothing is written and StaleLogError is thrown.
   */
  setNote(
    athlete: string,
    date: string,
    exercise: string,
    set: number | null,
    note: string,
    expected: string,
  ): Promise<string>;
  /** Add an activity to a day's `## Cardio`, creating the section or the day. Returns the new file text. */
  appendActivity(athlete: string, date: string, activity: ActivityInput | string): Promise<string>;
  /**
   * Delete the Nth activity of a day. Pass `expected` (the activity as the page showed it) whenever the page knows it: when the
   * Nth is a different one the file changed meanwhile, nothing is written and `StaleActivityError` is thrown. Returns the new file text ("" when the day was left with nothing and its
   * file was removed) and the line removed, so the delete can be undone by passing that line back to `appendActivity`, which keeps zone, distance and time.
   */
  removeActivity(
    athlete: string,
    date: string,
    index: number,
    expected?: Activity,
  ): Promise<{ text: string; removed: string }>;
  /** Create a planned day's log unless that day already has one. Returns whether it was created. */
  createDay(athlete: string, date: string, text: string): Promise<boolean>;
  /** Plan a session on a date: writes the day (`status: planned`, `## Plan`) unless that date already has a day. A day with only activities takes the plan and keeps them. Returns whether it was written. */
  planSession(athlete: string, date: string, text: string): Promise<PlannedDay | false>;
  /**
   * Put a day back as it was before `planSession` wrote it, only while the file still reads exactly as written
   * (checked under the file's lock). Any later change (a set, a note, another session) leaves it, and returns false.
   */
  revertPlan(athlete: string, date: string, planned: PlannedDay): Promise<boolean>;
  /**
   * Move a planned day to another date. Refused (nothing written) when `from` has no plan, has sets, cardio or notes (they belong to that date), or `to` has a day.
   * Only `date:` changes; the rest of the file is kept as written.
   */
  movePlan(athlete: string, from: string, to: string, options?: MoveOptions): Promise<PlanChange>;
  /**
   * Take a plan off a day with no sets. The file is removed when nothing else is in it (no cardio or notes);
   * otherwise only `## Plan` goes and `status:` becomes `done` (cardio) or `skipped` (notes only). Refused (nothing written) when the day has no plan or has sets.
   */
  removePlan(athlete: string, date: string): Promise<PlanChange>;
  /**
   * `removePlan` that also hands back what Undo needs, read and removed under one lock: `restore` is the day's whole
   * text, exactly as written, when the plan took the whole file with it (write it back with `planSession`); null when
   * the file stayed (cardio or notes are in it) or the plan was refused, so there is nothing to put back that way.
   */
  takePlan(athlete: string, date: string): Promise<{ change: PlanChange; restore: string | null }>;
  /**
   * Put another session's plan on a planned day. Only `session:` and `## Plan` change; cardio, notes and other front
   * matter stay, and `date:` too. Refused (nothing written) when the day has no plan or has sets, and `stale` when
   * `expected` is given and the day's `session:` is no longer it (changed elsewhere since the page was read). A text
   * for the session the day already has writes nothing. `previous` is the day's whole text before the change, exactly
   * as written: `changePlan(athlete, date, previous, <the new session>)` is the exact Undo, and refuses (`stale`) when
   * the day was changed again meanwhile.
   */
  changePlan(
    athlete: string,
    date: string,
    text: string,
    expected?: string,
  ): Promise<{ change: PlanChange | 'stale'; previous: string | null }>;
  /** Put another session on a day, as long as no set has been logged on it. Only `session:` and `## Plan` change; cardio, notes and other front matter are kept. Returns whether it was done. */
  replaceDay(athlete: string, date: string, text: string): Promise<boolean>;
  /** Create or replace an exercise (id = the name used in logs). Writes exercises.app.json and the coach exercises.md row. */
  saveExercise(id: string, exercise: ExerciseDisplay): Promise<void>;
  /** The athlete's program.md text, or null when there is none yet. */
  readProgramMd(athlete: string): Promise<string | null>;
  /** Change program.md with a pure text function (see lib/program.ts); creates it when missing. Returns the new text. */
  updateProgram(athlete: string, change: (markdown: string) => string): Promise<string>;
  /**
   * After a session is renamed in the split: every day (logged or planned) that carries the old name takes the new one,
   * so Next up still counts it (#915). Only the `session:` line changes.
   */
  renameSessionInLogs(athlete: string, from: string, to: string): Promise<void>;
  /** Other splits kept next to the active one (athletes/<id>/splits/*.md), each as program.md text. */
  listSplits(athlete: string): Promise<{ file: string; text: string }[]>;
  /** Mark the current program.md active, paused or ended. History is never touched. */
  setSplitStatus(athlete: string, status: SplitStatus): Promise<void>;
  /** Make `programMd` the active split. The current one is kept in the saved splits, never deleted. */
  startSplit(athlete: string, programMd: string): Promise<void>;
  /** Make a saved split active; the current one takes its place in the saved list. */
  activateSplit(athlete: string, file: string): Promise<void>;
  /** Copy a saved split. Returns the new file name. */
  duplicateSplit(athlete: string, file: string): Promise<string>;
  /** Remove a saved split; returns its text so it can be put back. */
  deleteSplit(athlete: string, file: string): Promise<string>;
  /** Put a deleted saved split back. */
  restoreSplit(athlete: string, file: string, text: string): Promise<void>;
  /** The athlete's profile.md text, or null when there is none. */
  readProfileMd(athlete: string): Promise<string | null>;
  /** Change profile.md with a pure text function (see lib/profile.ts); creates it when missing. */
  updateProfile(athlete: string, change: (markdown: string | null) => string): Promise<string>;
  /** Remove an app-side exercise entry (a custom exercise disappears; a bundled one reverts to its defaults). */
  removeExercise(id: string): Promise<void>;
  /**
   * Change one day's exercises during a workout (`editDayPlan`): the file is read and written under one lock, so a set
   * logged meanwhile is seen. A day with no file is refused as `no_plan`.
   */
  editPlanExercise(athlete: string, date: string, edit: PlanExerciseEdit): Promise<'done' | PlanEditRefusal>;
  /** Put an exercise in a superset with the next one of that day's plan, or take it out (`editDaySuperset`). */
  editPlanSuperset(athlete: string, date: string, exercise: string, change: SupersetChange): Promise<void>;
}

export interface MoveOptions {
  /** A target day with only activities takes the plan and keeps them, as `planSession` does (training early, #878). */
  overActivities?: boolean;
}

/** What `planSession` did to a day's file: its text before (null when there was none) and as written. */
export interface PlannedDay {
  before: string | null;
  after: string;
}

/** What a plan change did: `done`, or why it was refused with nothing written. */
export type PlanChange = 'done' | 'no_plan' | 'has_sets' | 'has_other' | 'exists';

/** App-only exercise fields and custom exercises; the coach plugin ignores this file. */
const SIDECAR = 'exercises.app.json';
const DATE = /^\d{4}-\d{2}-\d{2}$/;

/**
 * A set was edited on a day whose file changed elsewhere (the coach, another device, a sync) since the
 * app last read it, and the change touched the same exercise, so the set number may point at another set.
 * Nothing was written; reload the day and try again.
 */
export class StaleLogError extends Error {
  constructor(
    public readonly path: string,
    exercise: string,
  ) {
    super(
      `${exercise} changed in ${path.split('/').pop()} since it was opened, so nothing was saved. Open the day again to see the change, then try again.`,
    );
    this.name = 'StaleLogError';
  }
}

/** An exercise's logged sets in one section of a log text, as one comparable string. */
const setsIn = (markdown: string, exercise: string, aliases: Map<string, string>, section: SetSection): string => {
  const log = applyAliases(parseLog(markdown), aliases);
  return JSON.stringify(
    (section === 'Warmup' ? (log.warmup ?? []) : log.actual)
      .filter(a => a.exercise.toLowerCase() === exercise.trim().toLowerCase())
      .flatMap(a => a.sets),
  );
};

export function createFsStore(fs: DataFs, exercises: ExerciseNames): WritableStore {
  const logDir = (athlete: string) => `athletes/${athlete}/log`;
  const programPath = (athlete: string) => `athletes/${athlete}/program.md`;
  const splitsDir = (athlete: string) => `athletes/${athlete}/splits`;
  /** Write a split into the saved list under a free file name; returns the name. */
  const saveSplit = async (athlete: string, text: string): Promise<string> => {
    const base =
      (parseProgram(text).title || 'split')
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-|-$/g, '') || 'split';
    let file = `${base}.md`;
    for (let i = 2; await fs.exists(`${splitsDir(athlete)}/${file}`); i++) file = `${base}-${i}.md`;
    await fs.mkdirp(splitsDir(athlete));
    await fs.writeText(`${splitsDir(athlete)}/${file}`, text);
    return file;
  };
  /** Before another split takes program.md's place: save the current one (an active split becomes paused). */
  const keepCurrent = async (athlete: string): Promise<void> => {
    const path = programPath(athlete);
    if (!(await fs.exists(path))) return;
    const text = await fs.readText(path);
    const p = parseProgram(text);
    if (!p.sessions.length) return;
    await saveSplit(athlete, setMetaLine(text, 'status', p.status === 'active' ? 'paused' : p.status));
  };
  /** Each log's text as the app last read or wrote it, to notice changes made elsewhere. */
  const seen = new Map<string, string>();
  /** Writes to one file run one after the other, so two quick taps can't both read the old text. */
  const queues = new Map<string, Promise<unknown>>();
  const serial = <T>(path: string, job: () => Promise<T>): Promise<T> => {
    const run = (queues.get(path) ?? Promise.resolve()).then(job, job);
    queues.set(
      path,
      run.catch(() => undefined),
    );
    return run;
  };
  const write = async (path: string, text: string) => {
    await fs.writeText(path, text);
    seen.set(path, text);
  };
  /** A day's text when it holds a plan and no sets, else why a plan change is refused. */
  const readPlan = async (path: string): Promise<{ text: string } | { refused: 'no_plan' | 'has_sets' }> => {
    if (!(await fs.exists(path))) return { refused: 'no_plan' };
    const text = await fs.readText(path);
    if (!hasPlan(text)) return { refused: 'no_plan' };
    return parseLog(text).actual.some(x => x.sets.length) ? { refused: 'has_sets' } : { text };
  };
  const takePlan = async (athlete: string, date: string): Promise<{ change: PlanChange; restore: string | null }> => {
    if (!DATE.test(date)) throw new Error(`bad date "${date}"`);
    const path = `${logDir(athlete)}/${date}.md`;
    return serial(path, async () => {
      const found = await readPlan(path);
      if ('refused' in found) return { change: found.refused, restore: null };
      const next = removePlanFromLog(found.text);
      if (!isEmptyDay(next)) {
        await write(path, next);
        return { change: 'done' as const, restore: null };
      }
      await fs.remove(path);
      seen.delete(path);
      return { change: 'done' as const, restore: found.text };
    });
  };
  /** exercises.md's names and aliases, resolved the same way for reading logs and for editing sets. */
  const readAliases = async () =>
    withLegacyNames(
      (await fs.exists('exercises.md')) ? parseAliases(await fs.readText('exercises.md')) : new Map<string, string>(),
      exercises,
    );
  /**
   * A set logged under a catalog name makes sure the coach's exercises.md can resolve that name (an alias on the row
   * that stands for it, or a row of its own), so the plugin never calls it unknown. Nothing is written when the folder
   * has no exercises.md, the table already resolves it, or the name is not a bundled one (created exercises got
   * their row when they were saved).
   */
  const nameInCoachTable = (exercise: string) =>
    serial('exercises.md', async () => {
      const entry = exercises[exercise];
      if (!entry || !(await fs.exists('exercises.md'))) return;
      const md = await fs.readText('exercises.md');
      const next = withCoachName(md, exercise, entry);
      if (next !== md) await fs.writeText('exercises.md', next);
    });
  const readSidecar = async (): Promise<ExerciseNames> =>
    (await fs.exists(SIDECAR)) ? (JSON.parse(await fs.readText(SIDECAR)) as ExerciseNames) : {};
  /** One set added to a day with `add` (working sets and warm-ups differ only in where it lands). */
  const append = async (
    athlete: string,
    date: string,
    exercise: string,
    load: string,
    reps: string,
    add: typeof addSetToLog,
  ): Promise<string> => {
    if (!DATE.test(date)) throw new Error(`bad date "${date}"`);
    const path = `${logDir(athlete)}/${date}.md`;
    // Appending re-reads the file just before writing, so a change made elsewhere is kept.
    return serial(path, async () => {
      const before = (await fs.exists(path)) ? await fs.readText(path) : null;
      const after = add(before, { date, exercise, load, reps });
      await fs.mkdirp(logDir(athlete));
      await fs.writeText(path, after);
      // Only the app's own change counts as seen: a change made elsewhere is still news to the page.
      if (before === null || seen.get(path) === before) seen.set(path, after);
      await nameInCoachTable(exercise);
      return after;
    });
  };
  /** Change or delete the Nth set of a section, refused when it is not the one the page showed. */
  const update = async (
    section: SetSection,
    athlete: string,
    date: string,
    exercise: string,
    index: number,
    change: SetChange | null,
    expected?: SetChange,
  ): Promise<string> => {
    if (!DATE.test(date)) throw new Error(`bad date "${date}"`);
    const path = `${logDir(athlete)}/${date}.md`;
    return serial(path, async () => {
      const current = await fs.readText(path);
      // The page counts an exercise's sets across lines written under any of its aliases (readLogs); so does the edit.
      const aliases = await readAliases();
      // The set number came from the page. Changes to anything else are fine (the edit is applied to the
      // current text), but if the set there is not the one the page showed, the edit could hit another set.
      if (expected) {
        const there = setAt(current, exercise, index, aliases, section);
        const same = (a: string, b: string) =>
          a.trim().replace(/\s+/g, '').toLowerCase() === b.trim().replace(/\s+/g, '').toLowerCase();
        if (!there || !same(there.load, expected.load) || !same(there.reps, expected.reps))
          throw new StaleLogError(path, exercise);
      } else {
        // Without the shown set, fall back to the text last read for the page: refused if that exercise's sets
        // changed since. Weaker (any screen's read counts), so callers should pass `expected`.
        const shown = seen.get(path);
        if (
          shown !== undefined &&
          shown !== current &&
          setsIn(shown, exercise, aliases, section) !== setsIn(current, exercise, aliases, section)
        )
          throw new StaleLogError(path, exercise);
      }
      const after = updateSetInLog(current, exercise, index, change, aliases, section);
      // A day left with nothing at all (no plan, sets, cardio or notes) is removed rather than kept as an empty file.
      if (isEmptyDay(after)) {
        await fs.remove(path);
        seen.delete(path);
        return '';
      }
      await write(path, after);
      return after;
    });
  };
  return {
    async defaultAthlete() {
      const config = JSON.parse(await fs.readText('.coach.json')) as { default_athlete?: string };
      if (!config.default_athlete) throw new Error('.coach.json has no default_athlete');
      return config.default_athlete;
    },

    async readLogs(athlete) {
      const dir = logDir(athlete);
      if (!(await fs.exists(dir))) return {}; // a new athlete has no log folder yet
      const aliases = await readAliases();
      const logs: Logs = {};
      for (const file of (await fs.list(dir)).sort()) {
        const date = file.replace(/\.md$/, '');
        if (!DATE.test(date) || !file.endsWith('.md')) continue;
        const text = await fs.readText(`${dir}/${file}`);
        seen.set(`${dir}/${file}`, text);
        logs[date] = applyAliases(parseLog(text), aliases);
      }
      return logs;
    },

    async readReviews(athlete) {
      const dir = `athletes/${athlete}/reviews`;
      const reviews: Reviews = {};
      for (const file of (await fs.list(dir)).sort()) {
        if (file.endsWith('.md')) reviews[file.slice(0, -3)] = parseReview(await fs.readText(`${dir}/${file}`));
      }
      return reviews;
    },

    readExerciseAliases: readAliases,

    async readExerciseNames() {
      const known = { ...exercises, ...(await readSidecar()) };
      const table = (await fs.exists('exercises.md')) ? parseCoachRows(await fs.readText('exercises.md')) : [];
      return { ...coachEntries(table, known), ...known };
    },

    async saveExercise(id, exercise) {
      const all = await readSidecar();
      all[id] = exercise;
      await fs.writeText(SIDECAR, JSON.stringify(all, null, 2) + '\n');
      const md = (await fs.exists('exercises.md')) ? await fs.readText('exercises.md') : null;
      const next = upsertExerciseRow(md, id, exercise);
      if (next !== md) await fs.writeText('exercises.md', next);
    },

    async replaceDay(athlete, date, text) {
      const path = `${logDir(athlete)}/${date}.md`;
      return serial(path, async () => {
        if (await fs.exists(path)) {
          const old = await fs.readText(path);
          if (parseLog(old).actual.some(a => a.sets.length)) return false;
          // Keep the day's cardio, notes and other front matter; only the session and its plan change.
          const next = planOverCardio(old, text) ?? swapPlan(old, text);
          if (next !== old) await write(path, next);
          return true;
        }
        await fs.mkdirp(logDir(athlete));
        await write(path, text);
        return true;
      });
    },

    async planSession(athlete, date, text) {
      if (!DATE.test(date)) throw new Error(`bad date "${date}"`);
      const path = `${logDir(athlete)}/${date}.md`;
      return serial(path, async () => {
        if (await fs.exists(path)) {
          // A day with only activities takes the plan, keeping them (as Train's planNext does).
          const before = await fs.readText(path);
          const over = planOverCardio(before, text);
          if (over === null) return false;
          await write(path, over);
          return { before, after: over };
        }
        await fs.mkdirp(logDir(athlete));
        await write(path, text);
        return { before: null, after: text };
      });
    },

    async revertPlan(athlete, date, { before, after }) {
      if (!DATE.test(date)) throw new Error(`bad date "${date}"`);
      const path = `${logDir(athlete)}/${date}.md`;
      return serial(path, async () => {
        if (!(await fs.exists(path)) || (await fs.readText(path)) !== after) return false;
        if (before !== null) await write(path, before);
        else {
          await fs.remove(path);
          seen.delete(path);
        }
        return true;
      });
    },

    async movePlan(athlete, from, to, options) {
      if (!DATE.test(from) || !DATE.test(to)) throw new Error(`bad date "${DATE.test(from) ? to : from}"`);
      const a = `${logDir(athlete)}/${from}.md`;
      const b = `${logDir(athlete)}/${to}.md`;
      if (a === b) {
        const same = await serial(a, () => readPlan(a));
        return 'refused' in same ? same.refused : 'done';
      }
      // Both files are locked in a fixed order, so two moves can't wait on each other.
      const [first, second] = a < b ? [a, b] : [b, a];
      return serial(first, () =>
        serial(second, async () => {
          const found = await readPlan(a);
          if ('refused' in found) return found.refused;
          // Cardio and notes belong to the date they were written on, so a day that has them stays put.
          if (holdsDay(found.text)) return 'has_other';
          const moved = setPlanDate(found.text, to);
          let next: string | null = moved;
          if (await fs.exists(b))
            next = options?.overActivities ? planOntoActivities(await fs.readText(b), moved) : null;
          if (next === null) return 'exists';
          await write(b, next);
          await fs.remove(a);
          seen.delete(a);
          return 'done';
        }),
      );
    },

    async changePlan(athlete, date, text, expected) {
      if (!DATE.test(date)) throw new Error(`bad date "${date}"`);
      const path = `${logDir(athlete)}/${date}.md`;
      return serial(path, async () => {
        const found = await readPlan(path);
        if ('refused' in found) return { change: found.refused, previous: null };
        const current = parseLog(found.text).session?.trim();
        if (expected !== undefined && current !== expected.trim()) return { change: 'stale' as const, previous: null };
        // The same session again: nothing to write (a plan the coach wrote is not regenerated).
        if (parseLog(text).session?.trim() === current) return { change: 'done' as const, previous: found.text };
        const next = swapPlan(found.text, text);
        if (next !== found.text) await write(path, next);
        return { change: 'done' as const, previous: found.text };
      });
    },

    takePlan,

    async editPlanExercise(athlete, date, edit) {
      if (!DATE.test(date)) throw new Error(`bad date "${date}"`);
      const path = `${logDir(athlete)}/${date}.md`;
      return serial(path, async () => {
        if (!(await fs.exists(path))) return 'no_plan';
        const result = editDayPlan(await fs.readText(path), edit, await readAliases());
        if ('refused' in result) return result.refused;
        await write(path, result.text);
        return 'done';
      });
    },

    async editPlanSuperset(athlete, date, exercise, change) {
      if (!DATE.test(date)) throw new Error(`bad date "${date}"`);
      const path = `${logDir(athlete)}/${date}.md`;
      return serial(path, async () => {
        if (!(await fs.exists(path))) return;
        const old = await fs.readText(path);
        const next = editDaySuperset(old, exercise, change, await readAliases());
        if (next !== old) await write(path, next);
      });
    },

    async removePlan(athlete, date) {
      return (await takePlan(athlete, date)).change;
    },

    async listSplits(athlete) {
      const dir = splitsDir(athlete);
      const out: { file: string; text: string }[] = [];
      for (const file of (await fs.list(dir)).filter(f => f.endsWith('.md')).sort())
        out.push({ file, text: await fs.readText(`${dir}/${file}`) });
      return out;
    },

    async setSplitStatus(athlete, status) {
      const path = programPath(athlete);
      if (!(await fs.exists(path))) return;
      await fs.writeText(path, setMetaLine(await fs.readText(path), 'status', status === 'active' ? null : status));
    },

    async startSplit(athlete, programMd) {
      await keepCurrent(athlete);
      await fs.mkdirp(`athletes/${athlete}`);
      await fs.writeText(programPath(athlete), programMd);
    },

    async activateSplit(athlete, file) {
      const from = `${splitsDir(athlete)}/${file}`;
      const text = await fs.readText(from);
      await keepCurrent(athlete);
      await fs.writeText(programPath(athlete), setMetaLine(text, 'status', null));
      await fs.remove(from);
    },

    async duplicateSplit(athlete, file) {
      const text = await fs.readText(`${splitsDir(athlete)}/${file}`);
      const title = parseProgram(text).title || 'Split';
      const out = await saveSplit(
        athlete,
        setMetaLine(setSplitInfo(text, `${title} copy`, parseProgram(text).description), 'status', 'paused'),
      );
      return out;
    },

    async deleteSplit(athlete, file) {
      const path = `${splitsDir(athlete)}/${file}`;
      const text = await fs.readText(path);
      await fs.remove(path);
      return text;
    },

    async restoreSplit(athlete, file, text) {
      await fs.mkdirp(splitsDir(athlete));
      await fs.writeText(`${splitsDir(athlete)}/${file}`, text);
    },

    async createDay(athlete, date, text) {
      const path = `${logDir(athlete)}/${date}.md`;
      return serial(path, async () => {
        if (await fs.exists(path)) {
          // A day with only activities takes the plan too (its cardio and notes stay); any other file is left as it is.
          const over = planOverCardio(await fs.readText(path), text);
          if (over === null) return false;
          await write(path, over);
          return true;
        }
        await fs.mkdirp(logDir(athlete));
        await write(path, text);
        return true;
      });
    },

    async readProgramMd(athlete) {
      const path = `athletes/${athlete}/program.md`;
      return (await fs.exists(path)) ? fs.readText(path) : null;
    },

    async updateProgram(athlete, change) {
      const path = `athletes/${athlete}/program.md`;
      const before = (await fs.exists(path)) ? await fs.readText(path) : NEW_PROGRAM;
      const after = change(before);
      if ((await fs.exists(path)) && after === before) return after; // nothing changed: leave the file alone
      await fs.mkdirp(`athletes/${athlete}`);
      await fs.writeText(path, after);
      return after;
    },

    async renameSessionInLogs(athlete, from, to) {
      const dir = logDir(athlete);
      if (from === to || !(await fs.exists(dir))) return;
      for (const file of await fs.list(dir)) {
        if (!file.endsWith('.md') || !DATE.test(file.slice(0, -3))) continue;
        const path = `${dir}/${file}`;
        await serial(path, async () => {
          const text = await fs.readText(path);
          const next = renameLogSession(text, from, to);
          if (next !== text) await write(path, next);
        });
      }
    },

    async readProfileMd(athlete) {
      const path = `athletes/${athlete}/profile.md`;
      return (await fs.exists(path)) ? fs.readText(path) : null;
    },

    async updateProfile(athlete, change) {
      const path = `athletes/${athlete}/profile.md`;
      const before = (await fs.exists(path)) ? await fs.readText(path) : null;
      const after = change(before);
      if (after === before) return after; // nothing changed: leave the file alone
      await fs.mkdirp(`athletes/${athlete}`);
      await fs.writeText(path, after);
      return after;
    },

    async removeExercise(id) {
      const all = await readSidecar();
      delete all[id];
      await fs.writeText(SIDECAR, JSON.stringify(all, null, 2) + '\n');
      if (await fs.exists('exercises.md')) {
        const md = await fs.readText('exercises.md');
        const next = removeExerciseRow(md, id);
        if (next !== md) await fs.writeText('exercises.md', next);
      }
    },

    appendSet: (athlete, date, exercise, load, reps) => append(athlete, date, exercise, load, reps, addSetToLog),
    appendWarmup: (athlete, date, exercise, load, reps) => append(athlete, date, exercise, load, reps, addWarmupToLog),

    async appendActivity(athlete, date, activity) {
      if (!DATE.test(date)) throw new Error(`bad date "${date}"`);
      const path = `${logDir(athlete)}/${date}.md`;
      return serial(path, async () => {
        const before = (await fs.exists(path)) ? await fs.readText(path) : null;
        const after = addActivityToLog(before, date, activity);
        await fs.mkdirp(logDir(athlete));
        await fs.writeText(path, after);
        if (before === null || seen.get(path) === before) seen.set(path, after);
        return after;
      });
    },

    async removeActivity(athlete, date, index, expected) {
      if (!DATE.test(date)) throw new Error(`bad date "${date}"`);
      const path = `${logDir(athlete)}/${date}.md`;
      return serial(path, async () => {
        const { text, removed } = removeActivityFromLog(await fs.readText(path), index, expected);
        if (isEmptyDay(text)) {
          await fs.remove(path);
          seen.delete(path);
          return { text: '', removed };
        }
        await write(path, text);
        return { text, removed };
      });
    },

    async setNote(athlete, date, exercise, set, note, expected) {
      if (!DATE.test(date)) throw new Error(`bad date "${date}"`);
      const path = `${logDir(athlete)}/${date}.md`;
      return serial(path, async () => {
        const current = await fs.readText(path);
        const aliases = await readAliases();
        if (noteAt(current, exercise, set, aliases) !== expected) throw new StaleLogError(path, exercise);
        const after = setNoteInLog(current, exercise, set, note, aliases);
        if (after !== current) await write(path, after);
        return after;
      });
    },

    updateSet: (athlete, date, exercise, index, change, expected) =>
      update('Actual', athlete, date, exercise, index, change, expected),
    updateWarmup: (athlete, date, exercise, index, change, expected) =>
      update('Warmup', athlete, date, exercise, index, change, expected),
  };
}
