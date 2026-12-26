// What an action line says (#175): built from the tool's name and input and the command's result, in the person's
// units. The words are in strings.ts (Code rule 3); this only picks and joins them. A tool it doesn't know gets the
// plain fallback line, so a new write tool is never missing its Undo.
import { formatDate } from '../../../lib/dates';
import { MEASURES } from '../../../lib/profile';
import { heightUnit, weightUnit, type Units } from '../../../lib/units';
import type { ChatItem } from './items';
import { actionStrings as t, splitCardStrings } from './strings';

type Action = Extract<ChatItem, { kind: 'action' }>;
export interface ActionText {
  /** The line: what was written, and before → after for a change. */
  text: string;
  /** What the Undo button is named for ("Undo Bench Press 80 kg × 8"). */
  undoName: string;
}

interface LoggedSet {
  load: string;
  reps: string;
}
const obj = (x: unknown): Record<string, unknown> => (x && typeof x === 'object' ? (x as Record<string, unknown>) : {});
const str = (x: unknown, fallback = '') => (typeof x === 'string' ? x : fallback);
const num = (x: unknown, fallback = 0) => (typeof x === 'number' ? x : fallback);

/** A logged load in the person's units: "80" becomes "80 kg", "BW" stays, "BW+10" becomes "BW+10 kg". */
function loadText(load: string, units: Units): string {
  return /^BW$/i.test(load) ? 'BW' : t.loadWithUnit({ load, unit: weightUnit(units) });
}

const setText = (set: unknown, units: Units): string => {
  const { load, reps } = obj(set) as Partial<LoggedSet>;
  return t.set({ load: loadText(str(load), units), reps: str(reps) });
};

const dateText = (date: unknown, today: string) => (date === today || date === undefined ? t.today : str(date));

const measureList = (input: Record<string, unknown>, units: Units): string => {
  const values = Array.isArray(input.values) ? input.values : [];
  return values
    .map(v => {
      const { name, value } = obj(v);
      const label = MEASURES.find(m => m.key === name)?.label ?? str(name);
      return `${label.toLowerCase()} ${num(value)} ${heightUnit(units)}`;
    })
    .join(', ');
};

function entryText(item: Action, input: Record<string, unknown>): ActionText {
  const { units, today, tool } = item;
  const date = dateText(input.date, today);
  const bodyweight = tool === 'add_bodyweight' || input.kind === 'bodyweight';
  if (tool === 'delete_entry') {
    const what = bodyweight ? t.bodyweightEntry : t.measurementEntry;
    return { text: t.deletedEntry({ what, date }), undoName: what };
  }
  if (bodyweight) {
    const weight = `${num(input.value)} ${weightUnit(units)}`;
    const say = tool === 'add_bodyweight' ? t.addedBodyweight : t.changedBodyweight;
    return { text: say({ weight, date }), undoName: t.undoBodyweight({ weight }) };
  }
  const list = measureList(input, units);
  const make = tool === 'add_measurement' ? t.addedMeasurements : t.changedMeasurements;
  return { text: make({ list, date }), undoName: t.undoMeasurements({ list }) };
}

/** A started or swapped day. A swap is named only when a plan left its date (#878). */
function sessionText(tool: string, value: ReturnType<typeof obj>): ActionText {
  const session = str(value.session);
  const from = str(value.movedFrom);
  if (tool === 'swap_session' && !from) return { text: t.fallback, undoName: t.undoFallback };
  const text = from ? t.startedEarly({ session, date: formatDate(from) }) : t.startedSession({ session });
  return { text, undoName: t.undoSession({ session }) };
}

/** The line for one action item. */
export function actionText(item: Action): ActionText {
  const input = obj(item.input);
  const value = obj(item.value);
  const { units } = item;
  // A result without what the line needs (an older loop, a changed command): say it plainly, never "Logged  , set 1".
  const given = Array.isArray(value.sets) ? value.sets : [];
  const incomplete =
    (item.tool === 'log_sets' && (!str(value.exercise) || given.length === 0)) ||
    ((item.tool === 'edit_set' || item.tool === 'delete_set') && !str(value.exercise)) ||
    (item.tool === 'start_session' && !str(value.session)) ||
    (item.tool === 'create_split' && !str(value.split));
  if (incomplete) return { text: t.fallback, undoName: t.undoFallback };
  switch (item.tool) {
    case 'log_sets': {
      const sets = (Array.isArray(value.sets) ? value.sets : []).map(s => setText(s, units));
      const first = num(value.first, 1);
      const exercise = str(value.exercise);
      const joined = sets.join(', ');
      const text =
        sets.length > 1
          ? t.loggedMany({ exercise, sets: joined, first, last: first + sets.length - 1 })
          : t.logged({ exercise, sets: joined, first });
      return { text, undoName: t.undoSet({ exercise, set: joined }) };
    }
    case 'edit_set': {
      const exercise = str(value.exercise);
      const after = setText(value.after, units);
      const text = t.changedSet({
        exercise,
        set: num(value.set),
        before: setText(value.before, units),
        after,
      });
      return { text, undoName: t.undoSet({ exercise, set: after }) };
    }
    case 'delete_set': {
      const exercise = str(value.exercise);
      const was = setText(value.deleted, units);
      return {
        text: t.deletedSet({ exercise, set: num(value.set), was }),
        undoName: t.undoSet({ exercise, set: was }),
      };
    }
    case 'start_session':
    case 'swap_session':
      return sessionText(item.tool, value);
    case 'create_split': {
      const split = str(value.split);
      return { text: splitCardStrings.started({ split }), undoName: splitCardStrings.undoStarted({ split }) };
    }
    case 'add_bodyweight':
    case 'add_measurement':
    case 'edit_entry':
    case 'delete_entry':
      return entryText(item, input);
    case 'upsert_session': {
      const session = str(value.session) || str(input.name);
      return {
        text: value.added === true ? t.addedSession({ session }) : t.changedSession({ session }),
        undoName: t.undoSession({ session }),
      };
    }
    case 'set_rotation':
      return { text: t.changedRotation, undoName: t.undoRotation };
    case 'proposal': {
      // A card of several writes applied as one action (#180): one line, one Undo.
      const count = Array.isArray(item.value) ? item.value.length : 0;
      return { text: t.changedMany({ count }), undoName: t.undoMany({ count }) };
    }
    case 'edit_profile':
      return { text: t.changedProfile, undoName: t.undoProfile };
    default:
      return { text: t.fallback, undoName: t.undoFallback };
  }
}
