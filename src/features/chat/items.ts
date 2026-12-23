// The AI coach conversation as data (#169): what the transcript shows, in order. No sentences here (Code rule 3):
// the components of #175, #176 and #131 turn codes into text.
import { noticeFor } from './notices';
import type { ErrorCode } from '../../../lib/agent/client';
import type { LoopEvent, LoopResult } from '../../../lib/agent/loop';
import type { Proposal, ProposalReason } from '../../../lib/agent/tools/write';
import type { StructureDetail } from '../../../lib/agent/structure-diff';
import type { SetOut } from '../../../lib/agent/tools/read';
import type { Units } from '../../../lib/units';

/** What a delete would remove, looked up when its card appears (#177): data and codes, never sentences. */
export type DeleteDetail =
  | { kind: 'set'; exercise: string; set: SetOut }
  | { kind: 'split'; title: string; sessions: string[] }
  | { kind: 'weight'; value: number; unit: string }
  | { kind: 'measurements'; unit: string; values: { name: string; value: number }[] };

/** What a card shows of the file, looked up when it appears and again when Apply is tapped (#177, #179). */
export type CardDetail = DeleteDetail | StructureDetail;

export type ProposalState = 'waiting' | 'applied' | 'cancelled' | 'failed';
/** One write a confirm card holds: the tool and its input, as the model sent them. */
export type ProposalCall = Proposal['calls'][number];

export type ChatItem =
  | { key: string; kind: 'user'; text: string }
  /** The AI coach's words; grows as they stream in. */
  | { key: string; kind: 'answer'; text: string }
  /**
   * A write that ran. `action` is its Undo id (null when nothing changed); `value` is the command's result. `units`
   * and `today` are the person's when it ran, so the line keeps reading right if they change later (#175).
   */
  | {
      key: string;
      kind: 'action';
      tool: string;
      input: unknown;
      value?: unknown;
      action: string | null;
      files: string[];
      units: Units;
      today: string;
      undone: boolean;
      /** Undo found it already undone: the Undone line says so. */
      already?: true;
      /** Undo did not run, and the line says why while Undo stays: the file changed since, or something went wrong. */
      undoError?: 'stale' | 'failed';
    }
  /**
   * A write waiting for Apply (`proposal` is the id `AgentWrites.proposal` reads). `calls` is copied from it when the
   * turn pauses, so the card, and the Cancelled line after it, still say what it was once the proposal is gone (#176).
   */
  | {
      key: string;
      kind: 'proposal';
      proposal: string;
      reason: ProposalReason;
      state: ProposalState;
      calls: ProposalCall[];
      /**
       * For a delete card, what each call would remove; for a session or rotation card, what the file holds now; in the
       * order of `calls` (null where it could not be found).
       */
      details?: (CardDetail | null)[];
      units: Units;
      /** The person's today when it was asked, so a delete card says "today" for it. */
      today?: string;
      /** What the card showed no longer matched the file when Delete or Apply was tapped: it was refreshed and waits again. */
      changed?: true;
      /** An Apply failed after part of it was written and the rest could not be taken back: not "nothing changed" (#180). */
      partial?: true;
    }
  /** A call that failed; `code` is a tool failure code. */
  | { key: string; kind: 'failed'; tool: string; code: string; candidates?: string[]; read?: true }
  | { key: string; kind: 'error'; code: ErrorCode; retryAfter?: number }
  /** Claude was cut off after too many steps. */
  | { key: string; kind: 'stepLimit' };

export type ChatStatus = 'idle' | 'working' | 'paused';

/** The names a failed command offered instead (`detail.candidates`), when it offered any. */
export function candidatesOf(detail: unknown): string[] | undefined {
  const list = (detail as { candidates?: unknown } | null | undefined)?.candidates;
  if (!Array.isArray(list)) return undefined;
  const names = list.filter((name): name is string => typeof name === 'string' && name !== '');
  return names.length > 0 ? names : undefined;
}

/** The loop's `text` event: grow the answer in progress, or start one after anything else. */
export function appendText(items: ChatItem[], delta: string, key: string): ChatItem[] {
  const last = items.at(-1);
  if (last?.kind === 'answer') return [...items.slice(0, -1), { ...last, text: last.text + delta }];
  return [...items, { key, kind: 'answer', text: delta }];
}

/** Change the proposal item with this id. */
export function setProposalState(items: ChatItem[], proposal: string, state: ProposalState): ChatItem[] {
  return items.map(item => (item.kind === 'proposal' && item.proposal === proposal ? { ...item, state } : item));
}

/** Fill the waiting proposals' calls from the writes that hold them (the turn has paused, so they are complete). */
export function withCalls(items: ChatItem[], lookup: (id: string) => Proposal | undefined): ChatItem[] {
  return items.map(item =>
    item.kind === 'proposal' && item.state === 'waiting'
      ? { ...item, calls: lookup(item.proposal)?.calls ?? item.calls }
      : item,
  );
}

/** Add what the waiting delete, session and rotation proposals show (`found` has their details by proposal id). */
export function withDetails(items: ChatItem[], found: Map<string, (CardDetail | null)[]>): ChatItem[] {
  return items.map(item => {
    const details = item.kind === 'proposal' ? found.get(item.proposal) : undefined;
    return item.kind === 'proposal' && details ? { ...item, details } : item;
  });
}

/** A waiting card that no longer matched the file: show what is there now, and say it changed. */
export function withRefreshed(items: ChatItem[], proposal: string, details: (CardDetail | null)[]): ChatItem[] {
  return items.map(item =>
    item.kind === 'proposal' && item.proposal === proposal ? { ...item, details, changed: true as const } : item,
  );
}

/** One loop event into the transcript. `key` is for the item it may add. */
export function applyEvent(
  items: ChatItem[],
  event: LoopEvent,
  key: string,
  seen: { units: Units; today: string } = { units: 'metric', today: '' },
): ChatItem[] {
  switch (event.type) {
    case 'text':
      return appendText(items, event.delta, key);
    case 'action': {
      // An applied proposal reports its id as the input and each call's result as the value: its card is done, and
      // a card of one call reads as that call's own line, with its own Undo name (#176).
      const applied = event.tool === 'proposal' && typeof event.input === 'string' ? event.input : null;
      const card = items.find(item => item.kind === 'proposal' && item.proposal === applied);
      const only = card?.kind === 'proposal' && card.calls.length === 1 ? card.calls[0] : undefined;
      const values = Array.isArray(event.value) ? event.value : [];
      const own = only ? { tool: only.tool, input: only.input, value: values[0] } : undefined;
      const value = own ? own.value : event.value;
      const next: ChatItem = {
        key,
        kind: 'action',
        tool: own?.tool ?? event.tool,
        input: own ? own.input : event.input,
        ...(value !== undefined && { value }),
        action: event.action,
        files: event.files,
        units: seen.units,
        today: seen.today,
        undone: false,
      };
      const settled = applied ? setProposalState(items, applied, 'applied') : items;
      return [...settled, next];
    }
    case 'tool':
      return items;
    case 'proposal':
      return [
        ...items,
        {
          key,
          kind: 'proposal',
          proposal: event.id,
          reason: event.reason,
          state: 'waiting',
          calls: [],
          units: seen.units,
          today: seen.today,
        },
      ];
    case 'failed': {
      const candidates = event.read ? undefined : candidatesOf(event.detail);
      return [
        ...items,
        {
          key,
          kind: 'failed',
          tool: event.tool,
          code: event.code,
          ...(event.read && { read: true as const }),
          ...(candidates && { candidates }),
        },
      ];
    }
  }
}

/** Mark the action with this Undo id as undone (`already`: it had been, so the line says so). */
export function markUndone(items: ChatItem[], action: string, already = false): ChatItem[] {
  return items.map(item => {
    // A second tap on Undo finds the action gone: the line stays "Undone", it doesn't turn into "Already undone".
    if (item.kind !== 'action' || item.action !== action || item.undone) return item;
    const { undoError: _error, ...rest } = item;
    return { ...rest, undone: true, ...(already && { already: true as const }) };
  });
}

/** Undo did not run: the action's line says why; Undo stays. */
export function markUndoError(items: ChatItem[], action: string, error: 'stale' | 'failed'): ChatItem[] {
  return items.map(item =>
    item.kind === 'action' && item.action === action && !item.undone ? { ...item, undoError: error } : item,
  );
}

/** An item as `add` takes it: everything but its key. */
export type NewItem = ChatItem extends infer I ? (I extends ChatItem ? Omit<I, 'key'> : never) : never;

/** The item a finished turn leaves behind (an error, or the step limit), or null when it just ended. */
export function endOf(result: LoopResult): NewItem | null {
  if (result.status === 'error') {
    return {
      kind: 'error',
      code: result.code,
      ...(result.retryAfter !== undefined && { retryAfter: result.retryAfter }),
    };
  }
  return result.status === 'step_limit' ? { kind: 'stepLimit' } : null;
}

/**
 * After an Apply that reported no action: the proposal did not go through (its failure is already shown). `from` is
 * how many items the transcript had when the Apply began: only a `partial_write` reported after that belongs to this
 * Apply, so another card's earlier failure never marks this one (#180).
 */
export function failUnsettled(items: ChatItem[], proposal: string, from = 0): ChatItem[] {
  // `partial_write`: part of the failed change is still in the files, so the line must not say nothing changed.
  const partial = items
    .slice(from)
    .some(i => i.kind === 'failed' && i.tool === 'proposal' && i.code === 'partial_write');
  return items.map(item =>
    item.kind === 'proposal' && item.proposal === proposal && item.state === 'waiting'
      ? { ...item, state: 'failed', ...(partial && { partial: true as const }) }
      : item,
  );
}

/** Proposals still waiting become cancelled (the loop drops them when a new message is sent). */
export function cancelWaiting(items: ChatItem[]): ChatItem[] {
  return items.map(item =>
    item.kind === 'proposal' && item.state === 'waiting' ? { ...item, state: 'cancelled' } : item,
  );
}

/** The last thing the person said, which Try again sends once more. */
export function lastUserText(items: ChatItem[]): string | null {
  const last = items.findLast(item => item.kind === 'user');
  return last?.kind === 'user' ? last.text : null;
}

/** The transcript without its error notices: a retry replaces them with whatever comes next. */
export function withoutNotices(items: ChatItem[]): ChatItem[] {
  return items.filter(item => noticeFor(item) === null);
}
