// The cards of a paused turn (#176, #177): fills each waiting proposal with its calls and, for a delete, what the call
// would remove (the set, split or entry), read with the same read tools the AI coach itself uses (get_day, get_split,
// get_profile), so the card says what the file holds, not what the model remembers. A lookup that finds nothing gives
// null and the card falls back to the names in the call.
import { useEventCallback } from '@fluentui/react-components';
import type * as React from 'react';
import { callRead, getDay, getProfile, getSplit, type SetOut } from '../../../lib/agent/tools/read';
import type { CommandContext, ReadStore } from '../../../lib/commands';
import { withCalls, withDetails, type ChatItem, type DeleteDetail, type ProposalCall } from './items';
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
  const profile = await callRead(getProfile, store, ctx, { limit: 50 });
  if (profile.status !== 'read') return null;
  const value = obj(profile.value);
  if (input.kind === 'bodyweight') {
    const weight = arr(obj(value.bodyweight).entries)
      .map(obj)
      .find(e => e.date === input.date);
    return weight ? ({ kind: 'weight', value: num(weight.value), unit: str(weight.unit) } as const) : null;
  }
  const measures = obj(value.measurements);
  const entry = arr(measures.entries)
    .map(obj)
    .find(e => e.date === input.date);
  if (!entry) return null;
  const values = arr(entry.values).map(v => ({ name: str(obj(v).name), value: num(obj(v).value) }));
  return { kind: 'measurements', unit: str(measures.unit), values } as const;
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

/** Fill the cards of proposals the turn paused on; `mine` is the conversation it belongs to, which may be gone by then. */
export function useProposalCardsState({
  latest,
  generation,
  setItems,
}: {
  latest: React.RefObject<ChatOptions>;
  generation: React.RefObject<number>;
  setItems: React.Dispatch<React.SetStateAction<ChatItem[]>>;
}) {
  return useEventCallback(async (ids: string[], mine: number) => {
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
}
