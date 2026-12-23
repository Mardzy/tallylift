// What a confirm card says (#176): its title (the question), the change as lines, the button that applies it and
// why it waits. Built from the proposal's calls (tool and input) in the person's units; the words are in strings.ts.
// A tool it doesn't know gets the generic card, so a new write tool is never missing its Apply.
import type { ProposalReason } from '../../../lib/agent/tools/write';
import { weightUnit, type Units } from '../../../lib/units';
import type { ProposalCall } from './items';
import { splitSummary } from './splitText';
import { batchStrings, confirmStrings as t, splitCardStrings as split } from './strings';

export interface ProposalText {
  /** The question the card asks. */
  title: string;
  /** The change, one line each (empty when the title says it all). */
  lines: string[];
  /** The Apply button's label. */
  apply: string;
  /** Why it waits, when that isn't obvious from the change. */
  note?: string;
}

const obj = (x: unknown): Record<string, unknown> => (x && typeof x === 'object' ? (x as Record<string, unknown>) : {});
const num = (x: unknown): number | undefined => (typeof x === 'number' ? x : undefined);

/** A typed set as the person reads it: "50 kg × 7", "BW+10 kg × 8", "BW × 12". */
function setText(raw: unknown, units: Units): string {
  const set = obj(raw);
  const unit = weightUnit(units);
  const load = num(set.load);
  const loadText =
    set.bodyweight === true
      ? load
        ? t.bodyweightLoad({ load, unit })
        : t.bodyweight
      : load === undefined
        ? ''
        : t.loadUnit({ load, unit });
  const reps = num(set.reps);
  if (reps === undefined) return loadText;
  return loadText ? t.times({ load: loadText, reps }) : t.repsOnly({ reps });
}

interface Described {
  title: string;
  lines: string[];
  apply: string;
}

function describe(call: ProposalCall, units: Units): Described {
  const input = obj(call.input);
  switch (call.tool) {
    case 'log_sets': {
      const sets = (Array.isArray(input.sets) ? input.sets : []).map(s => setText(s, units));
      const exercise = typeof input.exercise === 'string' ? input.exercise : '';
      return {
        title: t.logSets({ exercise, sets: sets.join(', ') }),
        lines: sets.length > 1 ? sets.map(set => t.setLine({ set })) : [],
        apply: t.applyLog,
      };
    }
    case 'edit_set': {
      const to = setText(input, units);
      const seen = input.expected === undefined ? '' : setText(input.expected, units);
      return {
        title: t.changeSet({
          exercise: typeof input.exercise === 'string' ? input.exercise : '',
          set: num(input.set) ?? 1,
          to,
        }),
        // What the person saw, then what it becomes (the guard's `expected`, when the model sent it).
        lines: seen ? [t.removedLine({ set: seen }), t.setLine({ set: to })] : [],
        apply: t.apply,
      };
    }
    case 'add_bodyweight':
      return {
        title: t.addBodyweight({ weight: `${num(input.value) ?? ''} ${weightUnit(units)}`.trim() }),
        lines: [],
        apply: t.applyAdd,
      };
    case 'start_session':
      return { title: t.startSession, lines: [], apply: t.apply };
    case 'create_split':
      return {
        title: split.title({ name: splitSummary(input, units).name }),
        lines: [],
        apply: split.apply,
      };
    default:
      return { title: t.generic, lines: [], apply: t.apply };
  }
}

const NOTES: Partial<Record<ProposalReason, string>> = {
  untyped_numbers: t.untypedNumbers,
  swapped_numbers: t.swappedNumbers,
};

/** The card for a proposal's calls. */
export function proposalText(calls: ProposalCall[], reason: ProposalReason, units: Units): ProposalText {
  // Writes past the cap wait on one card that counts them; its list is the batch card's (#180).
  if (reason === 'write_cap') {
    return {
      title: batchStrings.title({ count: calls.length }),
      lines: [],
      apply: batchStrings.apply,
      note: batchStrings.note,
    };
  }
  const note = NOTES[reason];
  const done = calls.map(call => describe(call, units));
  const [only] = done;
  const text: ProposalText =
    done.length === 1 && only
      ? only
      : {
          title: done.length === 0 ? t.generic : t.many({ count: done.length }),
          lines: done.map(d => t.callLine({ text: d.title.replace(/\?$/, '') })),
          apply: done.length === 0 ? t.apply : t.applyAll,
        };
  return note ? { ...text, note } : text;
}
