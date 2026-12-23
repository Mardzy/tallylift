// What a split card lists (#178): the sessions with their exercises and the rotation, read from a `create_split`
// call's input in the person's units. Words come from strings.ts; a field the model left out is skipped, never shown
// as "undefined".
import { weightUnit, type Units } from '../../../lib/units';
import { splitCardStrings as t } from './strings';

export interface SplitSession {
  name: string;
  /** The session's description, empty when it has none. */
  description: string;
  /** One line per exercise. */
  exercises: string[];
}
export interface SplitSummary {
  name: string;
  /** The split's description, empty when it has none. */
  description: string;
  /** The session today becomes (the first in the rotation), empty when there is none. */
  first: string;
  sessions: SplitSession[];
  /** The rotation as one line, empty when there is none. */
  rotation: string;
}

const obj = (x: unknown): Record<string, unknown> => (x && typeof x === 'object' ? (x as Record<string, unknown>) : {});
const str = (x: unknown) => (typeof x === 'string' ? x : '');
const list = (x: unknown): unknown[] => (Array.isArray(x) ? x : []);

function exerciseLine(raw: unknown, units: Units): string {
  const k = obj(raw);
  const reps = obj(k.reps);
  const min = typeof reps.min === 'number' ? reps.min : undefined;
  const max = typeof reps.max === 'number' ? reps.max : undefined;
  const repsText = min === undefined || max === undefined ? '' : min === max ? String(min) : `${min}–${max}`;
  const sets = typeof k.sets === 'number' ? k.sets : 0;
  const load = typeof k.load === 'number' ? k.load : undefined;
  const loadText = load === undefined ? '' : load === 0 ? t.bodyweight : `${load} ${weightUnit(units)}`;
  return t.exercise({ name: str(k.exercise), sets, reps: repsText, load: loadText });
}

/** The whole split a `create_split` call describes. */
export function splitSummary(input: unknown, units: Units): SplitSummary {
  const split = obj(input);
  const sessions = list(split.sessions).map(raw => {
    const session = obj(raw);
    return {
      name: str(session.name),
      description: str(session.description).trim(),
      exercises: list(session.exercises).map(k => exerciseLine(k, units)),
    };
  });
  const rotation = list(split.rotation).filter((n): n is string => typeof n === 'string');
  return {
    name: str(split.name),
    description: str(split.description).trim(),
    first: rotation[0] ?? '',
    sessions,
    rotation: rotation.join(t.rotationJoin),
  };
}
