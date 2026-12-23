// What a session diff card and a rotation card say (#179): the question, the − and + lines and the notes, from the
// proposal's call and what the split holds (`details`, read when the card appeared). The words are in strings.ts.
import { diffSession, type SlotView, type StructureDetail } from '../../../lib/agent/structure-diff';
import type { CardDetail, ProposalCall } from './items';
import { editStrings as t } from './strings';

const EDITS = new Set(['upsert_session', 'set_rotation']);

/** True when the card holds one session edit or rotation change: it is a diff card. */
export const isEdit = (calls: ProposalCall[]): boolean => calls.length === 1 && EDITS.has(calls[0]!.tool);

export interface EditLine {
  /** Out of the file, or into it. */
  sign: 'remove' | 'add';
  text: string;
}

export interface EditText {
  title: string;
  lines: EditLine[];
  /** What else the person should know, one sentence each. */
  notes: string[];
}

const obj = (x: unknown): Record<string, unknown> => (x && typeof x === 'object' ? (x as Record<string, unknown>) : {});
const str = (x: unknown) => (typeof x === 'string' ? x.trim() : '');
const isStructure = (d: CardDetail | null | undefined): d is StructureDetail =>
  d?.kind === 'session' || d?.kind === 'rotation';

const slotText = (s: SlotView) => t.slot(s);
const out = (text: string): EditLine => ({ sign: 'remove', text });
const into = (text: string): EditLine => ({ sign: 'add', text });
const order = (names: string[]) => (names.length > 0 ? t.rotation({ sessions: names.join(t.arrow) }) : t.emptyRotation);

function sessionText(call: ProposalCall, detail: StructureDetail & { kind: 'session' }): EditText {
  const input = obj(call.input);
  // A session the file doesn't have (it moved on): the card has nothing to compare, and says Apply would fail.
  if (!detail.before && str(input.session) !== '') {
    const session = str(input.session);
    return { title: t.sessionTitle({ session }), lines: [], notes: [t.missingSession({ session })] };
  }
  const diff = diffSession(detail, input);
  const name = detail.before?.name ?? str(input.name);
  const lines: EditLine[] = [
    ...(diff.renamed ? [out(t.name({ name: diff.renamed.from })), into(t.name({ name: diff.renamed.to }))] : []),
    ...(diff.description
      ? [out(t.description({ text: diff.description.from })), into(t.description({ text: diff.description.to }))]
      : []),
    ...diff.removed.map(s => out(slotText(s))),
    ...diff.inserted.map(s => into(slotText(s))),
  ];
  const notes = [
    ...(diff.reordered ? [t.reordered] : []),
    ...(diff.rewritesSets ? [t.rewritesSets] : []),
    ...(diff.staleRotation && diff.renamed ? [t.staleRotation({ from: diff.renamed.from })] : []),
    ...(diff.ambiguousExercises.length > 0
      ? [t.ambiguousExercises({ names: diff.ambiguousExercises.join(', ') })]
      : []),
    ...(diff.unknownExercises.length > 0 ? [t.unknownExercises({ names: diff.unknownExercises.join(', ') })] : []),
    ...(diff.nameTaken ? [t.nameTaken({ name: str(input.name) })] : []),
    ...(lines.length === 0 && !diff.reordered ? [t.nothingChanges] : []),
  ];
  return { title: diff.added ? t.newSessionTitle({ session: name }) : t.sessionTitle({ session: name }), lines, notes };
}

function rotationText(detail: StructureDetail & { kind: 'rotation' }): EditText {
  const { before, after, nextBefore, nextAfter, unknown } = detail;
  const same = before.join('\n') === after.join('\n');
  const next =
    nextBefore && nextAfter
      ? [
          nextBefore === nextAfter
            ? t.nextStays({ session: nextAfter })
            : t.nextChanges({ from: nextBefore, to: nextAfter }),
        ]
      : [];
  return {
    title: t.rotationTitle,
    lines: same ? [] : [out(order(before)), into(order(after))],
    notes: [
      ...(unknown.length > 0 ? [t.unknownSessions({ names: unknown.join(', ') })] : []),
      ...(same ? [t.nothingChanges] : next),
    ],
  };
}

/** The card for a session edit or rotation change; without what the split holds, the question alone. */
export function editText(calls: ProposalCall[], details: (CardDetail | null)[] | undefined): EditText {
  const [call] = calls;
  const detail = details?.[0];
  if (!call || !isStructure(detail)) {
    const title = call?.tool === 'set_rotation' ? t.rotationTitle : t.generic;
    return { title, lines: [], notes: [] };
  }
  return detail.kind === 'session' ? sessionText(call, detail) : rotationText(detail);
}
