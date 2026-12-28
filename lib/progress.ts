// Personal records and weekly sets per muscle from the logged days (#970). Every `## Actual` set counts, whatever the
// day's status: a logged set was done. Pure functions; loads stay in kg, the screen converts.
import { GROUPS } from './templates.ts';
import type { ExerciseNames, LogSet, Logs } from './types.ts';

export interface DatedSet extends LogSet {
  date: string;
}

export interface ExerciseRecord {
  /** The log name. */
  id: string;
  name: string;
  kit: string;
  /** The most weight lifted, then the most reps at it; the first day it was done. With only bodyweight sets, the most added weight. */
  heaviest: DatedSet;
  bodyweight: boolean;
  /** The best estimated one-rep max in kg (Epley) and its set. Null for bodyweight exercises. */
  oneRepMax: { kg: number; set: DatedSet } | null;
}

/** Epley's estimate; one rep is the weight itself. */
export const estimatedOneRepMax = (kg: number, reps: number): number => (reps === 1 ? kg : kg * (1 + reps / 30));

/** "BW" is 0, "BW+10" is 10, "BW-20" (assisted) is -20. */
const added = (load: string): number => Number(load.slice(2) || 0);
const isBodyweight = (load: string): boolean => load.startsWith('BW');

function allSets(logs: Logs): Map<string, DatedSet[]> {
  const out = new Map<string, DatedSet[]>();
  for (const date of Object.keys(logs).sort()) {
    for (const { exercise, sets } of logs[date]!.actual) {
      // A set with no number of reps ("AMRAP") says nothing about what was done.
      const done = sets.filter(s => parseInt(s.reps, 10) > 0).map(s => ({ ...s, date }));
      if (done.length) out.set(exercise, [...(out.get(exercise) ?? []), ...done]);
    }
  }
  return out;
}

/** The first set that no later one beats. */
const best = (sets: DatedSet[], score: (s: DatedSet) => number): DatedSet =>
  sets.reduce((top, s) => {
    const more = score(s) - score(top) || parseInt(s.reps, 10) - parseInt(top.reps, 10);
    return more > 0 ? s : top;
  });

function recordOf(sets: DatedSet[]): Pick<ExerciseRecord, 'heaviest' | 'bodyweight' | 'oneRepMax'> {
  // One weighted set makes it a weighted exercise: kg and "BW+" can't be compared without the person's weight.
  const weighted = sets.filter(s => !isBodyweight(s.load));
  if (!weighted.length) return { heaviest: best(sets, s => added(s.load)), bodyweight: true, oneRepMax: null };
  const kg = (s: DatedSet) => estimatedOneRepMax(Number(s.load), parseInt(s.reps, 10));
  const top = weighted.reduce((a, b) => (kg(b) > kg(a) ? b : a));
  return {
    heaviest: best(weighted, s => Number(s.load)),
    bodyweight: false,
    oneRepMax: { kg: kg(top), set: top },
  };
}

/** One record per exercise ever logged, by name. */
export function personalRecords(logs: Logs, names: ExerciseNames): ExerciseRecord[] {
  return [...allSets(logs)]
    .map(([id, sets]) => ({ id, name: names[id]?.name ?? id, kit: names[id]?.kit ?? '', ...recordOf(sets) }))
    .sort((a, b) => a.name.localeCompare(b.name) || a.kit.localeCompare(b.kit));
}

export type MuscleGroup = (typeof GROUPS)[number][0] | 'forearms' | 'adductors' | 'abductors' | 'neck' | 'other';

const ORDER: MuscleGroup[] = [...GROUPS.map(([g]) => g), 'forearms', 'adductors', 'abductors', 'neck', 'other'];

/** The coach table's words that don't name their group. */
const COACH_WORDS: Record<string, MuscleGroup> = { quads: 'quadriceps', abs: 'abdominals', 'lower-back': 'back' };

/** The group a first muscle counts for, in the catalog's words or the coach table's ("back-lats", "shoulders-side"). */
export function muscleGroup(muscle: string | undefined): MuscleGroup {
  const m = muscle?.toLowerCase() ?? '';
  if (m === 'back' || m.startsWith('back-')) return 'back';
  if (m.startsWith('shoulders-')) return 'shoulders';
  if (Object.hasOwn(COACH_WORDS, m)) return COACH_WORDS[m]!;
  const group = GROUPS.find(([, ms]) => (ms as readonly string[]).includes(m))?.[0];
  return group ?? ORDER.find(g => g === m) ?? 'other';
}

export interface WeekVolume {
  /** The Monday, YYYY-MM-DD. */
  week: string;
  /** Only the groups with sets, in a fixed order. */
  muscles: { muscle: MuscleGroup; sets: number }[];
}

export function mondayOf(date: string): string {
  const d = new Date(`${date}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() - ((d.getUTCDay() + 6) % 7));
  return d.toISOString().slice(0, 10);
}

/** Sets per muscle for each week that has any, newest first. A set counts once, for the exercise's first muscle. */
export function weeklyVolume(logs: Logs, names: ExerciseNames): WeekVolume[] {
  const weeks = new Map<string, Map<MuscleGroup, number>>();
  for (const [date, log] of Object.entries(logs)) {
    for (const { exercise, sets } of log.actual) {
      if (!sets.length) continue;
      const week = mondayOf(date);
      const counts = weeks.get(week) ?? new Map<MuscleGroup, number>();
      const muscle = muscleGroup(names[exercise]?.primaryMuscles?.[0]);
      weeks.set(week, counts.set(muscle, (counts.get(muscle) ?? 0) + sets.length));
    }
  }
  return [...weeks]
    .sort(([a], [b]) => b.localeCompare(a))
    .map(([week, counts]) => ({
      week,
      muscles: ORDER.filter(g => counts.has(g)).map(muscle => ({ muscle, sets: counts.get(muscle)! })),
    }));
}
