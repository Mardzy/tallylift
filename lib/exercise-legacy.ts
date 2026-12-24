// Old exercise names (the coach table's, and the hand-written exercises.json's) that are the same movement as a
// free-exercise-db exercise. The catalog name is the standard: logs read under the old name count under the new one,
// and the old name stays only as a hidden alias. Names with no clear match (Pause Squat, Bayesian curls, cuff pressdowns,
// ...) are variations and keep their own entry.
import type { CoachRow } from './parse-log';
import type { ExerciseDisplay, ExerciseNames } from './types';

/** Lower-case old name → catalog id. Every target is checked against exercises.catalog.json by a unit test. */
export const LEGACY_NAMES: Readonly<Record<string, string>> = {
  'back squat': 'Barbell Squat',
  'barbell back squat': 'Barbell Squat',
  'front squat': 'Front Barbell Squat',
  'conventional deadlift': 'Barbell Deadlift',
  deadlift: 'Barbell Deadlift',
  'stiff-leg deadlift': 'Stiff-Legged Barbell Deadlift',
  'bench press': 'Barbell Bench Press - Medium Grip',
  'barbell bench press': 'Barbell Bench Press - Medium Grip',
  'incline bench press': 'Barbell Incline Bench Press - Medium Grip',
  'decline bench press': 'Decline Barbell Bench Press',
  'close-grip bench press': 'Close-Grip Barbell Bench Press',
  'incline dumbbell bench press': 'Incline Dumbbell Press',
  'dumbbell fly': 'Dumbbell Flyes',
  'incline dumbbell fly': 'Incline Dumbbell Flyes',
  'cable fly': 'Cable Crossover',
  'pec deck': 'Butterfly',
  'reverse pec deck': 'Reverse Machine Flyes',
  'machine chest press': 'Machine Bench Press',
  'overhead press': 'Standing Military Press',
  'arnold press': 'Arnold Dumbbell Press',
  'machine shoulder press': 'Machine Shoulder (Military) Press',
  'smith machine overhead press': 'Smith Machine Overhead Shoulder Press',
  'bent-over row': 'Bent Over Barbell Row',
  'barbell row': 'Bent Over Barbell Row',
  'dumbbell row': 'One-Arm Dumbbell Row',
  'single-arm dumbbell row': 'One-Arm Dumbbell Row',
  't-bar row': 'T-Bar Row with Handle',
  'lat pulldown': 'Wide-Grip Lat Pulldown',
  'lateral raise': 'Side Lateral Raise',
  'dumbbell lateral raise': 'Side Lateral Raise',
  'front raise': 'Front Dumbbell Raise',
  'upright row': 'Upright Barbell Row',
  'dumbbell curl': 'Dumbbell Bicep Curl',
  'machine biceps curl': 'Machine Bicep Curl',
  'skull crusher': 'EZ-Bar Skullcrusher',
  'triceps kickback': 'Tricep Dumbbell Kickback',
  'reverse curl': 'Reverse Barbell Curl',
  "farmer's carry": "Farmer's Walk",
  'ab wheel rollout': 'Ab Roller',
  crunch: 'Crunches',
  'hip thrust': 'Barbell Hip Thrust',
  'standing calf raise (barbell)': 'Standing Barbell Calf Raise',
  'standing calf raise (machine)': 'Standing Calf Raises',
  'leg press calf raise': 'Calf Press On The Leg Press Machine',
  // free-exercise-db has only the one-arm swing (no two-hand Kettlebell Swing), the nearest movement; a coach row
  // for the two-hand swing stays an alias of it so old sets still count.
  'kettlebell swing': 'One-Arm Kettlebell Swings',
};

/** The catalog id for an old name, only when that id is in `names` (a store without the catalog renames nothing). */
export const legacyTarget = (name: string, names: ExerciseNames): string | undefined => {
  const id = LEGACY_NAMES[name.trim().toLowerCase()];
  return id && id in names ? id : undefined;
};

/** `aliases` with every old name, and every name the table resolves to one, pointing at its catalog id. */
export function withLegacyNames(aliases: Map<string, string>, names: ExerciseNames): Map<string, string> {
  const out = new Map<string, string>();
  for (const [key, canonical] of aliases) out.set(key, legacyTarget(canonical, names) ?? canonical);
  for (const old of Object.keys(LEGACY_NAMES)) {
    const id = legacyTarget(old, names);
    if (id && !out.has(old)) out.set(old, id);
  }
  return out;
}

const EQUIPMENT: Record<string, string> = { bodyweight: 'body only', kettlebell: 'kettlebells', smith: 'machine' };
const MUSCLES: Record<string, string> = {
  quads: 'quadriceps',
  abs: 'abdominals',
  'back-upper': 'middle back',
  'lower-back': 'lower back',
  rear_delts: 'shoulders',
  delts: 'shoulders',
  'rear-delts': 'shoulders',
};

/**
 * The coach table's rows that have no entry yet, as library entries of their own: a row that is an old name for a
 * catalog exercise stays a hidden alias. Display only; exercises.md is never rewritten.
 */
export function coachEntries(rows: CoachRow[], names: ExerciseNames): ExerciseNames {
  const have = new Set(Object.keys(names).map(k => k.toLowerCase()));
  const claimed = new Set(
    Object.entries(names).flatMap(([id, e]) => [id, e.name, ...(e.aliases ?? [])].map(n => n.toLowerCase())),
  );
  const out: ExerciseNames = {};
  for (const r of rows) {
    if (have.has(r.name.toLowerCase()) || legacyTarget(r.name, names)) continue;
    const kind = r.equipment[0]?.split(':')[0] ?? '';
    const entry: ExerciseDisplay = { name: r.name, kit: '', side: '' };
    if (kind) entry.equipment = EQUIPMENT[kind] ?? kind;
    if (r.muscles.length) entry.primaryMuscles = r.muscles.slice(0, 1).map(m => MUSCLES[m] ?? m);
    const aliases = r.aliases.filter(a => !claimed.has(a.toLowerCase()) && a.toLowerCase() !== r.name.toLowerCase());
    if (aliases.length) entry.aliases = aliases;
    out[r.name] = entry;
  }
  return out;
}

/** An entry kept only so its old name still opens: it is archived and the catalog has the same movement. */
export const isHiddenOld = (id: string, e: ExerciseDisplay, names: ExerciseNames): boolean =>
  !!e.archived && !!legacyTarget(id, names);
