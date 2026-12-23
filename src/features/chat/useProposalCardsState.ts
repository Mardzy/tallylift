// The cards of a paused turn (#176, #177): fills each waiting proposal with its calls and, for a delete, what the call
// would remove (the set, split or entry), read with the same read tools the AI coach itself uses (get_day, get_split,
// and the profile), so the card says what the file holds, not what the model remembers. A lookup that finds nothing gives
// null and the card falls back to the names in the call.
import { useEventCallback } from '@fluentui/react-components';
import type * as React from 'react';
import { callRead, getDay, getSplit, type SetOut } from '../../../lib/agent/tools/read';
import { MEASURES, parseProfile } from '../../../lib/profile';
import { fromCm, fromKg, heightUnit, weightUnit } from '../../../lib/units';
import type { CommandContext, ReadStore } from '../../../lib/commands';
import { withCalls, withDetails, withRefreshed, type ChatItem, type DeleteDetail, type ProposalCall } from './items';
import type { ChatOptions } from './useChatState';

const obj = (x: unknown): Record<string, unknown> => (x && typeof x === 'object' ? (x as Record<string, unknown>) : {});
const arr = (x: unknown): unknown[] => (Array.isArray(x) ? x : []);
const str = (x: unknown) => (typeof x === 'string' ? x : '');
const num = (x: unknown) => (typeof x === 'number' ? x : 0);
const same = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase();

async function lookupSet(input: Record<string, unknown>, store: ReadStore, ctx: CommandContext) {
  const date = str(input.date) || ctx.today;
  const day = await callRead(getDay, store, ctx, { date });
  if (day.status !== 'read') return null;
  const exercises = arr(obj(day.value).exercises).map(obj);
  const mine = exercises.find(e => same(str(e.exercise), str(input.exercise)));
  const done = arr(mine?.done);
  const set = done[num(input.set) - 1];
  return set && mine ? ({ kind: 'set', exercise: str(mine.exercise), set: set as SetOut } as const) : null;
}

async function lookupSplit(input: Record<string, unknown>, store: ReadStore, ctx: CommandContext) {
  const split = await callRead(getSplit, store, ctx, { split: str(input.split) });
  if (split.status !== 'read') return null;
  const value = obj(split.value);
  return {
    kind: 'split',
    title: str(value.title),
    sessions: arr(value.sessions).map(s => str(obj(s).name)),
  } as const;
}

async function lookupEntry(input: Record<string, unknown>, store: ReadStore, ctx: CommandContext) {
  const profile = parseProfile(await store.readProfileMd(ctx.athlete));
  if (input.kind === 'bodyweight') {
    const weight = profile.weights.find(w => w.date === input.date);
    return weight
      ? ({ kind: 'weight', value: fromKg(weight.kg, ctx.units), unit: weightUnit(ctx.units) } as const)
      : null;
  }
  const entry = profile.measurements.find(m => m.date === input.date);
  if (!entry) return null;
  const values = MEASURES.filter(k => entry[k.key] !== undefined).map(k => ({
    name: k.key,
    value: fromCm(entry[k.key]!, ctx.units),
  }));
  return { kind: 'measurements', unit: heightUnit(ctx.units), values } as const;
}

async function lookupOne(call: ProposalCall, store: ReadStore, ctx: CommandContext): Promise<DeleteDetail | null> {
  const input = obj(call.input);
  try {
    if (call.tool === 'delete_set') return await lookupSet(input, store, ctx);
    if (call.tool === 'delete_split') return await lookupSplit(input, store, ctx);
    if (call.tool === 'delete_entry') return await lookupEntry(input, store, ctx);
  } catch {
    // A lookup that fails only costs the card its detail.
  }
  return null;
}

/** What each call would remove, in order; undefined when none of them is a delete that has something to look up. */
export async function lookupDetails(
  calls: ProposalCall[],
  store: ReadStore,
  ctx: CommandContext,
): Promise<(DeleteDetail | null)[] | undefined> {
  if (!calls.some(c => ['delete_set', 'delete_split', 'delete_entry'].includes(c.tool))) return undefined;
  return Promise.all(calls.map(call => lookupOne(call, store, ctx)));
}

type Proposal = Extract<ChatItem, { kind: 'proposal' }>;

/**
 * The cards of a paused turn. `fill` completes them when the turn pauses; `guardFor` makes the guard Delete runs: Delete removes
 * whatever the file holds now, so if that is no longer what the card showed, the card is refreshed (and says so)
 * instead of applying, and the person decides again. `mine` is the conversation, which may be gone by then.
 */
export function useProposalCardsState({
  latest,
  generation,
  setItems,
}: {
  latest: React.RefObject<ChatOptions>;
  generation: React.RefObject<number>;
  setItems: React.Dispatch<React.SetStateAction<ChatItem[]>>;
}) {
  const fill = useEventCallback(async (ids: string[], mine: number) => {
    const { env } = latest.current;
    const found = new Map<string, (DeleteDetail | null)[]>();
    for (const id of ids) {
      const calls = env.writes.proposal(id)?.calls;
      const details = calls && (await lookupDetails(calls, env.store, env.context()));
      if (details) found.set(id, details);
    }
    if (mine !== generation.current) return;
    setItems(items =>
      withDetails(
        withCalls(items, id => latest.current.env.writes.proposal(id)),
        found,
      ),
    );
  });
  /**
   * The guard for Delete: true when the card still shows what the file holds; false after refreshing it instead (and
   * `kept()` says so, so the card stays up rather than counting as not applied).
   */
  const guardFor = (card: Proposal) => {
    let kept = false;
    const guard = async () => {
      const { env } = latest.current;
      const mine = generation.current;
      const now = await lookupDetails(card.calls, env.store, env.context());
      kept = !!now && JSON.stringify(now) !== JSON.stringify(card.details);
      if (kept && mine === generation.current) setItems(items => withRefreshed(items, card.proposal, now!));
      return !kept;
    };
    return { guard, kept: () => kept };
  };
  return { fill, guardFor };
}
