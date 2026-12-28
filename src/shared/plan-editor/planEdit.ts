import { exerciseNames } from '../../../lib/exercise-catalog';
import { defaultKg, validatePlan, type PlanIssue, type PlanSession, type PlanSlot } from '../../../lib/templates';

export const MIN_SETS = 1;
export const MAX_SETS = 10;
const DEFAULT_KG = 20;

/** The list with one item moved one place, or the same list at either end. */
export function move<T>(list: readonly T[], index: number, by: -1 | 1): T[] {
  const to = index + by;
  if (index < 0 || index >= list.length || to < 0 || to >= list.length) return [...list];
  const out = [...list];
  [out[index], out[to]] = [out[to] as T, out[index] as T];
  return out;
}

export const removeAt = <T>(list: readonly T[], index: number): T[] => list.filter((_, i) => i !== index);

/** The exercise's own placeholder starting weight; 0 is bodyweight. */
function startingKg(exercise: string): number {
  return defaultKg(exercise) ?? (exerciseNames[exercise]?.equipment === 'body only' ? 0 : DEFAULT_KG);
}

/** A new slot: 3 sets of 8-12 at the exercise's placeholder weight. */
export function newSlot(exercise: string): PlanSlot {
  return { exercise, sets: 3, reps: [8, 12], kg: startingKg(exercise) };
}

export const withSlots = (session: PlanSession, slots: PlanSlot[]): PlanSession => ({ ...session, slots });

export function editSlot(session: PlanSession, index: number, change: Partial<PlanSlot>): PlanSession {
  return withSlots(
    session,
    session.slots.map((slot, i) => (i === index ? { ...slot, ...change } : slot)),
  );
}

/** What is wrong with this session on its own; the rotation is the caller's. */
export function sessionIssues(session: PlanSession): PlanIssue[] {
  const alone = { name: '', description: '', rotation: [session.name], sessions: [session] };
  return validatePlan(alone).filter(i => !i.code.startsWith('rotation-'));
}

/** The issues about the session's name, shown under its field, and the rest, shown above the list. */
export function splitIssues(issues: readonly PlanIssue[]): { name: PlanIssue[]; other: PlanIssue[] } {
  const name = issues.filter(i => i.code.startsWith('session-name-'));
  return { name, other: issues.filter(i => !name.includes(i)) };
}

/** The session's own issues and the ones the caller found, each once, name issues apart from the rest. */
export function shownIssues(
  session: PlanSession,
  extra: readonly PlanIssue[],
): { name: PlanIssue[]; other: PlanIssue[] } {
  const seen = new Set<string>();
  return splitIssues(
    [...sessionIssues(session), ...extra].filter(i => {
      const key = JSON.stringify(i);
      return seen.has(key) ? false : (seen.add(key), true);
    }),
  );
}

/** What is wrong with a rotation: it is empty, or names a session the plan doesn't have. */
export function rotationIssues(rotation: readonly string[], sessionNames: readonly string[]): PlanIssue[] {
  const names = new Set(sessionNames.map(n => n.trim().toLowerCase()));
  const out: PlanIssue[] = [];
  if (!rotation.length) out.push({ code: 'rotation-empty', params: {} });
  if (rotation.some(r => !names.has(r.trim().toLowerCase())))
    out.push({ code: 'rotation-unknown-session', params: {} });
  return out;
}

/** The places in the rotation whose name is no session of the plan. */
export function unknownEntries(rotation: readonly string[], sessionNames: readonly string[]): number[] {
  const names = new Set(sessionNames.map(n => n.trim().toLowerCase()));
  return rotation.flatMap((r, i) => (names.has(r.trim().toLowerCase()) ? [] : [i]));
}
