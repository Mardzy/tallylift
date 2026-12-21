// The AI coach's loop (#126): the person's message goes to Claude, Claude's tool calls run on the device, results go
// back, until Claude answers in words or a call needs the person's Apply.
//
// - Manual Messages API loop: tools run here, against local files, and a confirm needs the loop to stop and wait.
// - Read tools and `apply` writes run at once. A call that becomes a proposal (confirm tier, numbers not typed, write
//   cap) pauses the loop: `send` returns `paused`, and `resume` carries the person's Apply or Not now back to Claude.
// - All tool calls of one reply are answered in one message, as the API requires.
// - Conversation lives in memory only; it is never written to the data folder.
// Results are data and codes, never sentences (Code rule 3).
import type { CommandContext, ReadStore } from '../commands/index.ts';
import { ChatClientError, DEFAULT_MODEL, mapError } from './client.ts';
import type { ChatClient, ChatMessage, ChatReply, ContentBlock, ErrorCode, SystemBlock } from './client.ts';
import { SYSTEM_PROMPT, volatileContext } from './prompt.ts';
import { callRead, isReadTool } from './tools/read.ts';
import type { ToolRegistry } from './tools/registry.ts';
import type { AgentWrites, ApplyOutcome, ToolOutcome, WriteTurn } from './tools/write.ts';

/** Model calls one message may take; a runaway tool loop stops here. */
export const MAX_STEPS = 12;

/** What the screen shows as the loop works (#128, #129). */
export type LoopEvent =
  | { type: 'text'; delta: string }
  /** A write ran. `action` is its Undo id (null when nothing changed). */
  | { type: 'action'; tool: string; input: unknown; action: string | null; files: string[] }
  /** A write waits for Apply: show its card (`writes.proposal(id)`). */
  | { type: 'proposal'; id: string; reason: 'confirm_tier' | 'untyped_numbers' | 'write_cap' }
  /** A call failed; `code` is a tool failure code. */
  | { type: 'failed'; tool: string; code: string };

export type LoopResult =
  | { status: 'done' }
  /** Waiting for Apply or Not now on these proposals (`resume` each). */
  | { status: 'paused'; proposals: string[] }
  | { status: 'error'; code: ErrorCode; retryAfter?: number }
  /** The caller's AbortSignal fired. */
  | { status: 'stopped' }
  /** MAX_STEPS model calls and still tool calls: Claude was cut off. */
  | { status: 'step_limit' };

export type Decision = 'apply' | 'cancel';

export interface AgentLoopOptions {
  client: ChatClient;
  registry: ToolRegistry;
  writes: AgentWrites;
  /** Reads (read tools, today's context) go through the same store the writes use. */
  store: ReadStore;
  /** Athlete, units and today, read fresh each message (the person may change units between messages). */
  context: () => CommandContext;
  /** The model from settings (#127). */
  model?: () => string;
  onEvent?: (event: LoopEvent) => void;
}

export interface AgentLoop {
  /** The person's message. Cancels proposals still waiting from before. */
  send(text: string, signal?: AbortSignal): Promise<LoopResult>;
  /** The person tapped Apply or Not now on a proposal the loop paused for. */
  resume(proposal: string, decision: Decision, signal?: AbortSignal): Promise<LoopResult>;
  /** Forget the conversation. */
  reset(): void;
}

interface ToolUse {
  id: string;
  name: string;
  input: unknown;
}
type ToolResult = { type: 'tool_result'; tool_use_id: string; content: string; is_error?: true };

/** A reply's tool calls waiting for the person: `slots` has a result per call, null until known. */
interface Pending {
  slots: (ToolResult | null)[];
  /** proposal id → the slots (indexes) whose calls it holds. */
  waiting: Map<string, number[]>;
  /** Proposal ids in the order they were raised. */
  ids: string[];
  /** The tool_use id of each slot. */
  useIds: string[];
  turn: WriteTurn;
  ctx: CommandContext;
}

const result = (id: string, value: unknown, error = false): ToolResult => ({
  type: 'tool_result',
  tool_use_id: id,
  content: JSON.stringify(value),
  ...(error && { is_error: true as const }),
});
const failedResult = (id: string, code: string, detail?: unknown) =>
  result(id, { status: 'failed', code, ...(detail ? { detail } : {}) }, true);

const toolUsesOf = (content: ContentBlock[]): ToolUse[] =>
  content.flatMap(b => (b.type === 'tool_use' ? [{ id: String(b.id), name: String(b.name), input: b.input }] : []));

/** How a reply that ended without a tool call stopped, as an error code, or null when it finished normally. */
function stopError(reply: ChatReply): ErrorCode | null {
  if (reply.stopReason === 'refusal') return 'refused';
  if (reply.stopReason === 'max_tokens' || reply.stopReason === 'model_context_window_exceeded') return 'too_long';
  return null;
}

function applyResult(id: string, outcome: ApplyOutcome): ToolResult {
  if (outcome.status === 'applied') {
    return result(id, { status: 'applied', action: outcome.action, files: outcome.files, values: outcome.values });
  }
  return failedResult(id, outcome.code, {
    ...outcome.detail,
    ...(outcome.call !== undefined && { call: outcome.call }),
  });
}

export function createAgentLoop(options: AgentLoopOptions): AgentLoop {
  const { client, registry, writes, store } = options;
  const emit = options.onEvent ?? (() => {});
  const model = options.model ?? (() => DEFAULT_MODEL);
  let messages: ChatMessage[] = [];
  let pending: Pending | null = null;
  let queue: Promise<unknown> = Promise.resolve();
  const serial = <T>(work: () => Promise<T>): Promise<T> => {
    const run = queue.then(work);
    queue = run.catch(() => {});
    return run;
  };

  /** Run one tool call; fills its slot, or leaves it null and records the proposal it waits on. */
  async function runTool(use: ToolUse, index: number, ctx: CommandContext, p: Pending): Promise<void> {
    const tool = registry.get(use.name);
    if (!tool) {
      p.slots[index] = failedResult(use.id, 'not_found');
      return;
    }
    if (isReadTool(tool)) {
      const out = await callRead(tool, store, ctx, use.input);
      if (out.status === 'failed') emit({ type: 'failed', tool: use.name, code: out.code });
      p.slots[index] =
        out.status === 'read'
          ? result(use.id, out)
          : failedResult(use.id, out.code, 'detail' in out ? out.detail : undefined);
      return;
    }
    const out: ToolOutcome = await p.turn.call(tool, use.input);
    if (out.status === 'proposed') {
      const slots = p.waiting.get(out.proposal) ?? [];
      if (slots.length === 0) {
        p.ids.push(out.proposal);
        emit({ type: 'proposal', id: out.proposal, reason: out.reason });
      }
      p.waiting.set(out.proposal, [...slots, index]);
      return;
    }
    if (out.status === 'failed') {
      emit({ type: 'failed', tool: use.name, code: out.code });
      p.slots[index] = failedResult(use.id, out.code, out.detail);
      return;
    }
    emit({ type: 'action', tool: use.name, input: use.input, action: out.action, files: out.files });
    p.slots[index] = result(use.id, { status: 'applied', action: out.action, files: out.files, value: out.value });
  }

  const request = async (ctx: CommandContext) => {
    const system: SystemBlock[] = [
      { type: 'text', text: SYSTEM_PROMPT, cache_control: { type: 'ephemeral' } },
      { type: 'text', text: await volatileContext(store, ctx) },
    ];
    return { model: model(), system, tools: registry.definitions, messages };
  };

  /** Model calls until Claude answers in words, or something needs the person. */
  async function run(turn: WriteTurn, ctx: CommandContext, signal?: AbortSignal): Promise<LoopResult> {
    for (let step = 0; step < MAX_STEPS; step++) {
      let reply: ChatReply;
      try {
        reply = await client.send(await request(ctx), delta => emit({ type: 'text', delta }), signal);
      } catch (error) {
        if (signal?.aborted) return { status: 'stopped' };
        const mapped = error instanceof ChatClientError ? error : mapError(error);
        return mapped.retryAfter === undefined
          ? { status: 'error', code: mapped.code }
          : { status: 'error', code: mapped.code, retryAfter: mapped.retryAfter };
      }
      const uses = toolUsesOf(reply.content);
      const failure = uses.length === 0 ? stopError(reply) : null;
      if (failure) return { status: 'error', code: failure };
      messages.push({ role: 'assistant', content: reply.content });
      if (uses.length === 0) return { status: 'done' };
      const p: Pending = {
        slots: uses.map(() => null),
        waiting: new Map(),
        ids: [],
        useIds: uses.map(u => u.id),
        turn,
        ctx,
      };
      for (const [index, use] of uses.entries()) await runTool(use, index, ctx, p);
      if (p.waiting.size > 0) {
        pending = p;
        return { status: 'paused', proposals: [...p.ids] };
      }
      messages.push({ role: 'user', content: p.slots as ToolResult[] });
    }
    return { status: 'step_limit' };
  }

  /** Answer every call that waits with `cancelled`, dropping the cards. */
  function cancelPending(p: Pending): ToolResult[] {
    for (const [id, slots] of p.waiting) {
      writes.dismiss(id);
      for (const slot of slots) p.slots[slot] = result(p.useIds[slot] ?? '', { status: 'cancelled' });
    }
    p.waiting.clear();
    return p.slots as ToolResult[];
  }

  return {
    send: (text, signal) =>
      serial(async () => {
        const answers = pending ? cancelPending(pending) : [];
        pending = null;
        messages.push({ role: 'user', content: [...answers, { type: 'text', text }] });
        const ctx = options.context();
        return run(writes.beginTurn(text, ctx), ctx, signal);
      }),
    resume: (proposal, decision, signal) =>
      serial(async () => {
        const p = pending;
        const slots = p?.waiting.get(proposal);
        if (!p || !slots) return { status: 'done' };
        if (decision === 'cancel') {
          writes.dismiss(proposal);
          for (const slot of slots) p.slots[slot] = result(p.useIds[slot] ?? '', { status: 'cancelled' });
        } else {
          const outcome = await writes.apply(proposal);
          if (outcome.status === 'applied') {
            emit({ type: 'action', tool: 'proposal', input: proposal, action: outcome.action, files: outcome.files });
          } else {
            // A failed Apply drops the card. A card kept after a `partial_write` could be applied again and log a
            // set twice; for the others Claude can read again and propose anew.
            writes.dismiss(proposal);
            emit({ type: 'failed', tool: 'proposal', code: outcome.code });
          }
          for (const slot of slots) p.slots[slot] = applyResult(p.useIds[slot] ?? '', outcome);
        }
        p.waiting.delete(proposal);
        if (p.waiting.size > 0) return { status: 'paused', proposals: [...p.waiting.keys()] };
        pending = null;
        messages.push({ role: 'user', content: p.slots as ToolResult[] });
        return run(p.turn, p.ctx, signal);
      }),
    reset: () => {
      if (pending) cancelPending(pending);
      pending = null;
      messages = [];
    },
  };
}
