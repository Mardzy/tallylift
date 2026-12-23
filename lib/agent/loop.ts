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
import type {
  ChatClient,
  ChatMessage,
  ChatReply,
  ChatRequest,
  ContentBlock,
  ErrorCode,
  SystemBlock,
} from './client.ts';
import { SYSTEM_PROMPT, volatileContext } from './prompt.ts';
import { callRead, isReadTool, type ReadTool } from './tools/read.ts';
import type { ToolRegistry } from './tools/registry.ts';
import type { AgentWrites, ApplyAttempt, ApplyOutcome, ProposalReason, ToolOutcome, WriteTurn } from './tools/write.ts';

/** Model calls one message may take; a runaway tool loop stops here. */
export const MAX_STEPS = 12;

/** What the screen shows as the loop works (#128, #129). */
export type LoopEvent =
  | { type: 'text'; delta: string }
  /** A write ran. `action` is its Undo id (null when nothing changed); `value` is the command's own result (what it changed, in the person's units), for the line the transcript shows. */
  | { type: 'action'; tool: string; input: unknown; action: string | null; files: string[]; value?: unknown }
  /** A write waits for Apply: show its card (`writes.proposal(id)`). */
  | { type: 'proposal'; id: string; reason: ProposalReason }
  /** A call failed; `code` is a tool failure code. */
  | { type: 'failed'; tool: string; code: string; detail?: unknown; read?: true }
  /** A tool call starts (`tool` is its name) or the reply's calls are all done (null): the screen's working line says what runs. */
  | { type: 'tool'; tool: string | null };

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
/** Checked just before an Apply writes: false means the card no longer says what would happen. */
export type Guard = () => Promise<boolean>;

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
  /**
   * `guard` (Apply only) is checked inside the write's own serial step: false means what the person was shown no
   * longer holds, so nothing is written and the proposal still waits (`paused`).
   */
  resume(proposal: string, decision: Decision, signal?: AbortSignal, guard?: Guard): Promise<LoopResult>;
  /** Run the model again on the conversation as it stands, after an error: the last message is not added twice. */
  retry(signal?: AbortSignal): Promise<LoopResult>;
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

/** What every step of the loop works on: the options, the conversation and the proposals waiting for the person. */
interface Session {
  client: ChatClient;
  registry: ToolRegistry;
  writes: AgentWrites;
  store: ReadStore;
  context: () => CommandContext;
  model: () => string;
  emit: (event: LoopEvent) => void;
  messages: ChatMessage[];
  /** What the person last said, for the turn a retry starts. */
  lastText: string;
  pending: Pending | null;
}

/** Run a read tool call; fills its slot. */
async function runRead(s: Session, tool: ReadTool, use: ToolUse, ctx: CommandContext): Promise<ToolResult> {
  const out = await callRead(tool, s.store, ctx, use.input);
  if (out.status === 'read') return result(use.id, out);
  // A read's detail is for Claude (file names, ids), not for the screen to offer as choices.
  s.emit({ type: 'failed', tool: use.name, code: out.code, read: true });
  return failedResult(use.id, out.code, out.detail);
}

/** Run one tool call; fills its slot, or leaves it null and records the proposal it waits on. */
async function runTool(s: Session, use: ToolUse, index: number, p: Pending): Promise<void> {
  s.emit({ type: 'tool', tool: use.name });
  const tool = s.registry.get(use.name);
  if (!tool) {
    p.slots[index] = failedResult(use.id, 'not_found');
    return;
  }
  if (isReadTool(tool)) {
    p.slots[index] = await runRead(s, tool, use, p.ctx);
    return;
  }
  const out: ToolOutcome = await p.turn.call(tool, use.input);
  if (out.status === 'proposed') {
    const slots = p.waiting.get(out.proposal) ?? [];
    if (slots.length === 0) {
      p.ids.push(out.proposal);
      s.emit({ type: 'proposal', id: out.proposal, reason: out.reason });
    }
    p.waiting.set(out.proposal, [...slots, index]);
  } else if (out.status === 'failed') {
    s.emit({ type: 'failed', tool: use.name, code: out.code, ...(out.detail ? { detail: out.detail } : {}) });
    p.slots[index] = failedResult(use.id, out.code, out.detail);
  } else {
    s.emit({
      type: 'action',
      tool: use.name,
      input: use.input,
      action: out.action,
      files: out.files,
      value: out.value,
    });
    p.slots[index] = result(use.id, { status: 'applied', action: out.action, files: out.files, value: out.value });
  }
}

async function buildRequest(s: Session, ctx: CommandContext): Promise<ChatRequest> {
  const system: SystemBlock[] = [
    { type: 'text', text: SYSTEM_PROMPT, cache_control: { type: 'ephemeral' } },
    { type: 'text', text: await volatileContext(s.store, ctx) },
  ];
  return { model: s.model(), system, tools: s.registry.definitions, messages: s.messages };
}

/** One model call; its reply, or the error as a result for the caller. */
async function callModel(s: Session, ctx: CommandContext, signal?: AbortSignal): Promise<ChatReply | LoopResult> {
  try {
    const request = await buildRequest(s, ctx);
    return await s.client.send(request, delta => s.emit({ type: 'text', delta }), signal);
  } catch (error) {
    if (signal?.aborted) return { status: 'stopped' };
    const { code, retryAfter } = error instanceof ChatClientError ? error : mapError(error);
    return retryAfter === undefined ? { status: 'error', code } : { status: 'error', code, retryAfter };
  }
}

const isReply = (value: ChatReply | LoopResult): value is ChatReply => 'content' in value;

/** Model calls until Claude answers in words, or something needs the person. */
async function runSteps(s: Session, turn: WriteTurn, ctx: CommandContext, signal?: AbortSignal): Promise<LoopResult> {
  for (let step = 0; step < MAX_STEPS; step++) {
    const reply = await callModel(s, ctx, signal);
    if (!isReply(reply)) return reply;
    const uses = toolUsesOf(reply.content);
    const failure = uses.length === 0 ? stopError(reply) : null;
    if (failure) return { status: 'error', code: failure };
    s.messages.push({ role: 'assistant', content: reply.content });
    if (uses.length === 0) return { status: 'done' };
    const p: Pending = {
      slots: uses.map(() => null),
      waiting: new Map(),
      ids: [],
      useIds: uses.map(u => u.id),
      turn,
      ctx,
    };
    for (const [index, use] of uses.entries()) await runTool(s, use, index, p);
    s.emit({ type: 'tool', tool: null });
    if (p.waiting.size > 0) {
      s.pending = p;
      return { status: 'paused', proposals: [...p.ids] };
    }
    s.messages.push({ role: 'user', content: p.slots as ToolResult[] });
  }
  return { status: 'step_limit' };
}

/** Answer every call that waits with `cancelled`, dropping the cards. */
function cancelPending(s: Session, p: Pending): ToolResult[] {
  for (const [id, slots] of p.waiting) {
    s.writes.dismiss(id);
    for (const slot of slots) p.slots[slot] = result(p.useIds[slot] ?? '', { status: 'cancelled' });
  }
  p.waiting.clear();
  return p.slots as ToolResult[];
}

async function sendMessage(s: Session, text: string, signal?: AbortSignal): Promise<LoopResult> {
  const answers = s.pending ? cancelPending(s, s.pending) : [];
  s.pending = null;
  s.messages.push({ role: 'user', content: [...answers, { type: 'text', text }] });
  s.lastText = text;
  const ctx = s.context();
  return runSteps(s, s.writes.beginTurn(text, ctx), ctx, signal);
}

/** After an error: ask the model again with the conversation as it stands, which still ends with the person's turn. */
async function retryTurn(s: Session, signal?: AbortSignal): Promise<LoopResult> {
  if (s.messages.at(-1)?.role !== 'user') return { status: 'done' };
  const ctx = s.context();
  return runSteps(s, s.writes.beginTurn(s.lastText, ctx), ctx, signal);
}

/** Apply a proposal and report it. A failed Apply drops the card: kept after a `partial_write`, it could be applied
 * again and log a set twice; after the others Claude reads again and proposes anew. */
async function applyProposal(s: Session, proposal: string, guard?: Guard): Promise<ApplyAttempt> {
  const outcome = await s.writes.apply(proposal, guard);
  if (outcome.status === 'changed') return outcome;
  if (outcome.status === 'applied') {
    s.emit({
      type: 'action',
      tool: 'proposal',
      input: proposal,
      action: outcome.action,
      files: outcome.files,
      value: outcome.values,
    });
  } else {
    s.writes.dismiss(proposal);
    s.emit({ type: 'failed', tool: 'proposal', code: outcome.code });
  }
  return outcome;
}

async function resumeProposal(
  s: Session,
  proposal: string,
  decision: Decision,
  signal?: AbortSignal,
  guard?: Guard,
): Promise<LoopResult> {
  const p = s.pending;
  const slots = p?.waiting.get(proposal);
  if (!p || !slots) return { status: 'done' };
  if (decision === 'cancel') {
    s.writes.dismiss(proposal);
    for (const slot of slots) p.slots[slot] = result(p.useIds[slot] ?? '', { status: 'cancelled' });
  } else {
    const outcome = await applyProposal(s, proposal, guard);
    // The guard said it changed: nothing ran, the proposal still waits and the person decides again.
    if (outcome.status === 'changed') return { status: 'paused', proposals: [...p.waiting.keys()] };
    for (const slot of slots) p.slots[slot] = applyResult(p.useIds[slot] ?? '', outcome);
  }
  p.waiting.delete(proposal);
  if (p.waiting.size > 0) return { status: 'paused', proposals: [...p.waiting.keys()] };
  s.pending = null;
  s.messages.push({ role: 'user', content: p.slots as ToolResult[] });
  return runSteps(s, p.turn, p.ctx, signal);
}

export function createAgentLoop(options: AgentLoopOptions): AgentLoop {
  const s: Session = {
    client: options.client,
    registry: options.registry,
    writes: options.writes,
    store: options.store,
    context: options.context,
    model: options.model ?? (() => DEFAULT_MODEL),
    emit: options.onEvent ?? (() => undefined),
    messages: [],
    lastText: '',
    pending: null,
  };
  let queue: Promise<unknown> = Promise.resolve();
  const serial = <T>(work: () => Promise<T>): Promise<T> => {
    const run = queue.then(work);
    queue = run.catch(() => undefined);
    return run;
  };
  return {
    send: (text, signal) => serial(() => sendMessage(s, text, signal)),
    retry: signal => serial(() => retryTurn(s, signal)),
    resume: (proposal, decision, signal, guard) => serial(() => resumeProposal(s, proposal, decision, signal, guard)),
    reset: () => {
      if (s.pending) cancelPending(s, s.pending);
      s.pending = null;
      s.messages = [];
    },
  };
}
