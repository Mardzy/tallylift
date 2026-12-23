// What a delete card says (#177): its title (the question) and the body lines, from the proposal's calls and what
// they would remove (`details`, read when the card appeared). The words are in strings.ts. A delete it can't describe
// still gets a card; the title just says less.
import { MEASURES } from '../../../lib/profile';
import { AGENT_TOOLS } from '../../../lib/agent/tools/registry';
import type { SetOut } from '../../../lib/agent/tools/read';
import { actionStrings as a, confirmStrings as c, deleteStrings as t } from './strings';
import type { DeleteDetail, ProposalCall } from './items';

const DESTRUCTIVE = new Set(AGENT_TOOLS.filter(tool => tool.destructive).map(tool => tool.definition.name));

/** True when any call removes something: the card is a delete card. */
export const isDelete = (calls: ProposalCall[]): boolean => calls.some(call => DESTRUCTIVE.has(call.tool));

export interface DeleteText {
  title: string;
  /** What goes, one line each. */
  lines: string[];
}

const obj = (x: unknown): Record<string, unknown> => (x && typeof x === 'object' ? (x as Record<string, unknown>) : {});
const str = (x: unknown) => (typeof x === 'string' ? x : '');

/** A set as it reads: "50 kg × 7", "BW+10 kg × 8", "BW × 12". */
export function setOutText(set: SetOut): string {
  const unit = set.unit ?? '';
  let load = '';
  if (set.bodyweight) load = set.load ? c.bodyweightLoad({ load: set.load, unit }) : c.bodyweight;
  else if (set.load !== undefined) load = c.loadUnit({ load: set.load, unit });
  else if (set.loadRange) load = `${set.loadRange[0]}–${set.loadRange[1]} ${unit}`;
  else if (set.loadText) load = set.loadText;
  return load ? a.set({ load, reps: String(set.reps) }) : String(set.reps);
}

const dateText = (date: unknown, today: string) => (!date || date === today ? t.today : str(date));
const measureLabel = (name: string) => MEASURES.find(m => m.key === name)?.label.toLowerCase() ?? name;

function describe(call: ProposalCall, detail: DeleteDetail | null, today: string): DeleteText {
  const input = obj(call.input);
  const date = dateText(input.date, today);
  switch (call.tool) {
    case 'delete_set': {
      const set = typeof input.set === 'number' ? input.set : 1;
      const exercise = detail?.kind === 'set' ? detail.exercise : str(input.exercise);
      const body =
        detail?.kind === 'set'
          ? t.setBody({ exercise, set: setOutText(detail.set), date })
          : t.setBodyUnknown({ exercise, date });
      return { title: t.setTitle({ set }), lines: [body] };
    }
    case 'delete_split': {
      const title = detail?.kind === 'split' ? detail.title : str(input.split);
      const sessions = detail?.kind === 'split' && detail.sessions.length > 0 ? detail.sessions.join(', ') : '';
      return {
        title: t.splitTitle({ split: title }),
        lines: [t.splitBody, ...(sessions ? [t.splitSessions({ sessions })] : [])],
      };
    }
    case 'delete_exercise':
      return { title: t.exerciseTitle({ exercise: str(input.exercise) }), lines: [t.exerciseBody] };
    case 'delete_entry': {
      if (input.kind === 'bodyweight') {
        const weight = detail?.kind === 'weight' ? [t.valueUnit({ value: detail.value, unit: detail.unit })] : [];
        return {
          title: date === t.today ? t.weightTitleToday : t.weightTitle({ date }),
          lines: weight.map(v => t.entryBody({ values: v, date })),
        };
      }
      const found = detail?.kind === 'measurements' ? detail : null;
      const what = found?.values.length === 1 ? measureLabel(found.values[0]!.name) : t.measurements;
      const values = (found?.values ?? []).map(v => {
        const value = t.valueUnit({ value: v.value, unit: found!.unit });
        return found!.values.length === 1 ? value : t.namedValue({ name: measureLabel(v.name), value });
      });
      return {
        title: date === t.today ? t.measurementsTitleToday({ what }) : t.measurementsTitle({ what, date }),
        lines: values.length > 0 ? [t.entryBody({ values: values.join(', '), date })] : [],
      };
    }
    default:
      return { title: t.generic, lines: [] };
  }
}

/** The card for a proposal that deletes: one call reads as its own question, several as a list of them. */
export function deleteText(
  calls: ProposalCall[],
  details: (DeleteDetail | null)[] | undefined,
  today: string,
): DeleteText {
  const parts = calls.map((call, i) => describe(call, details?.[i] ?? null, today));
  const [only] = parts;
  if (parts.length === 1 && only) return only;
  if (parts.length === 0) return { title: t.generic, lines: [] };
  return {
    title: t.many({ count: parts.length }),
    lines: parts.map(p => c.callLine({ text: p.title.replace(/\?$/, '') })),
  };
}
