import { roundSets, type Plan } from '../../../../lib/templates';
import type { ExerciseNames } from '../../../../lib/types';

export interface CheckSummary {
  /** Direct sets per muscle group in one trip round the rotation. */
  sets: { group: string; sets: number }[];
  /** The muscle groups with no direct work. A note, never a judgement: plenty of people leave some out on purpose. */
  missing: string[];
}

/** What the check step shows about a plan: the groups are names, the screen words them. */
export function checkSummary(plan: Plan, library: ExerciseNames): CheckSummary {
  const sets = Object.entries(roundSets(plan, library)).map(([group, n]) => ({ group, sets: n }));
  return { sets, missing: sets.filter(s => s.sets === 0).map(s => s.group) };
}
