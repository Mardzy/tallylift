import { formatDate } from './dates.ts';
// Turn parsed logs into the data one session page shows.
// Pure functions: no file or network access. Data comes from a TrainingStore (lib/store/).
import { rowNotes } from './notes.ts';
import { supersetOf } from './superset.ts';
import type { ExerciseLine, ExerciseNames, LogSet, Logs, SessionData, SessionRow, SetGoal } from './types.ts';

/** The usual order of the split; reviews list exercises in it. */
export const SPLIT_ORDER = ['push a', 'pull a', 'push b', 'pull b', 'legs'];

export const fmt = ({ load, reps }: LogSet): string => `${load} × ${reps}`;
const noon = (d: string): Date => new Date(`${d}T12:00:00`);
export const shortDate = (d: string): string => formatDate(d);
/** "16 Nov": the compact form inside a review period range. */
export const rangeDate = (d: string): string => noon(d).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
const longDate = (d: string): string =>
  noon(d).toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' });

/** All sets of an exercise in one section, across every line it appears on. */
function setsOf(lines: ExerciseLine[], exercise: string): LogSet[] {
  return lines.filter(l => l.exercise === exercise).flatMap(l => l.sets);
}

/** A planned set as the page shows it. AMRAP sets read "max"; set 3 also gets its rest note. */
function goal({ load, reps }: LogSet, index: number): SetGoal {
  if (!/amrap|max/i.test(reps)) return { load, reps };
  return index === 2 ? { load, reps: 'max', note: '30 s rest' } : { load, reps: 'max' };
}

/**
 * The plan by exercise, in the order first planned. An exercise planned in two blocks (a warm-up and the work sets,
 * #916) is one entry with both blocks' sets, so the sets logged for it are counted once, in order.
 */
export function plannedExercises(log: Logs[string]): { exercise: string; sets: SetGoal[] }[] {
  const byName = new Map<string, SetGoal[]>();
  for (const { exercise, sets } of log.plan) byName.set(exercise, [...(byName.get(exercise) ?? []), ...sets.map(goal)]);
  return [...byName].map(([exercise, sets]) => ({ exercise, sets }));
}

/** How many sets of an exercise `## Actual` holds, across every line it is on (#912). */
export const loggedCount = (log: Logs[string], exercise: string): number => setsOf(log.actual, exercise).length;

/** A day's `## Actual` lines if it is finished (status done, or none given), otherwise none. */
export function finishedSets(logs: Logs, date: string): ExerciseLine[] {
  const log = logs[date];
  return log && (log.status === null || log.status === 'done') ? log.actual : [];
}

/** The last earlier finished day with sets for this exercise. */
function previous(logs: Logs, date: string, exercise: string): { date: string; sets: LogSet[] } | null {
  const earlier = Object.keys(logs)
    .filter(d => d < date)
    .sort()
    .reverse();
  for (const d of earlier) {
    const sets = setsOf(finishedSets(logs, d), exercise);
    if (sets.length) return { date: d, sets };
  }
  return null;
}

/** Today's and last time's notes of an exercise, each only when there is one. */
function notesOf(logs: Logs, today: Logs[string], last: string | undefined, exercise: string) {
  const notes = rowNotes(today.actual, exercise);
  const previousNotes = last ? rowNotes(finishedSets(logs, last), exercise) : undefined;
  return { ...(notes && { notes }), ...(previousNotes && { previousNotes }) };
}

/**
 * The superset each planned exercise is in. A superset is neighbours with the same letter: a letter on an exercise whose
 * neighbours lack it (moved apart, or only one has it) is no superset.
 */
function supersets(log: Logs[string]): Map<string, string> {
  const names = [...new Set(log.plan.map(p => p.exercise))];
  const letters = names.map(
    name =>
      log.plan
        .filter(p => p.exercise === name)
        .map(p => supersetOf(p.note))
        .find(Boolean) ?? null,
  );
  return new Map(
    names.flatMap((name, i): [string, string][] => {
      const letter = letters[i];
      return letter && (letters[i - 1] === letter || letters[i + 1] === letter) ? [[name, letter]] : [];
    }),
  );
}

/** Today's warm-up sets of an exercise, only when there are some. */
function warmupsOf(log: Logs[string], exercise: string) {
  const sets = setsOf(log.warmup ?? [], exercise);
  return sets.length ? { warmups: sets.map(fmt) } : {};
}

/**
 * The session page's data for one day.
 * @param logs       from TrainingStore.readLogs
 * @param exercises  from TrainingStore.readExerciseNames
 * @param date       YYYY-MM-DD; that day's log must have a "## Plan"
 */
export function buildSession(logs: Logs, exercises: ExerciseNames, date: string): SessionData {
  const log = logs[date];
  if (!log) throw new Error(`no log file for ${date}; plan the session first`);
  if (!log.plan.length && !hasSets(log)) throw new Error(`${date} has no "## Plan" lines`);

  const grouped = supersets(log);
  const planned = plannedExercises(log).map(({ exercise, sets }): SessionRow => {
    // A name the list does not have (deleted, or written by the coach) shows as written; one must not empty Train (#911).
    const shown = exercises[exercise];
    const last = previous(logs, date, exercise);
    const did = setsOf(log.actual, exercise);
    return {
      id: exercise,
      name: shown?.name ?? exercise,
      kit: shown?.kit || '',
      side: shown?.side || '',
      previous: last ? last.sets.map(fmt) : [],
      previousDate: last ? shortDate(last.date) : '',
      goals: sets,
      did: did.length ? did.map(fmt) : null,
      ...warmupsOf(log, exercise),
      ...(grouped.has(exercise) && { superset: grouped.get(exercise)! }),
      ...notesOf(logs, log, last?.date, exercise),
    };
  });

  // Sets logged for an exercise the plan does not have (Quick add, #821) get a row of their own, after the plan's.
  // Warm-ups alone do not: a row with no goals reads as done, and warm-ups count nowhere.
  const inPlan = new Set(log.plan.map(p => p.exercise));
  const extra = [...new Set(log.actual.filter(a => a.sets.length).map(a => a.exercise))]
    .filter(id => !inPlan.has(id))
    .map((id): SessionRow => {
      const shown = exercises[id];
      const last = previous(logs, date, id);
      return {
        id,
        name: shown?.name ?? id,
        kit: shown?.kit || '',
        side: shown?.side || '',
        previous: last ? last.sets.map(fmt) : [],
        previousDate: last ? shortDate(last.date) : '',
        goals: [],
        did: setsOf(log.actual, id).map(fmt),
        ...warmupsOf(log, id),
        ...notesOf(logs, log, last?.date, id),
      };
    });
  const rows = [...planned, ...extra];
  return { date, title: log.session, longDate: longDate(date), rows };
}

/** The exercise to do now (the phone page's "Now"): the first with nothing reported; -1 when all are. */
export function currentIndex(rows: SessionRow[]): number {
  return rows.findIndex(r => r.did === null);
}

const hasSets = (log: Logs[string] | undefined): boolean => !!log?.actual.some(a => a.sets.length);

/**
 * Every day that has a plan, oldest first. With `today`, days after it are left out: a plan dated ahead (#31) is an
 * upcoming plan, never the day in progress. A day after today that already has sets is real data (a wrong date on a
 * phone, a coach log), so it stays in and shows as the day in progress instead of vanishing.
 */
export function plannedDates(logs: Logs, today?: string): string[] {
  return Object.keys(logs)
    .filter(d => (logs[d]?.plan.length ?? 0) > 0 && (today === undefined || d <= today || hasSets(logs[d])))
    .filter(d => today === undefined || !stuckPast(logs[d]!, d, today))
    .sort();
}

/**
 * A past plan nobody started that cannot move (cardio or notes are written on it, #577), so it must not be the day in
 * progress either (#599): Train goes on to the next session as if the day were not there. It stays in Results.
 */
const stuckPast = (log: Logs[string], d: string, today: string): boolean =>
  d < today && log.status === 'planned' && !!log.held && !hasSets(log);

/** The plans dated after `today` that are not started (`status: planned`, no sets), oldest first. */
export function upcomingPlans(logs: Logs, today: string): string[] {
  return Object.keys(logs)
    .filter(d => {
      const log = logs[d];
      return d > today && !!log && log.plan.length > 0 && log.status === 'planned' && !hasSets(log);
    })
    .sort();
}

/** Days with sets but no plan (a set from Quick add on a day with no file, #821), oldest first. A day dated ahead with sets is real data too, as in `plannedDates`. */
export function unplannedDates(logs: Logs): string[] {
  return Object.keys(logs)
    .filter(d => !logs[d]!.plan.length && hasSets(logs[d]))
    .sort();
}
