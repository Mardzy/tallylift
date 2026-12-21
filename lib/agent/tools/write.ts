// Write tools (#120): a command from lib/commands turned into an AI coach tool, and the guards around every call.
//
// - Tier: `apply` tools run at once and return an action the person can Undo (sets, bodyweight, measurements,
//   profile details); `confirm` tools return a proposal that runs only when the person taps Apply (structure and
//   deletes).
// - Your numbers only: an `apply` call whose numbers weren't all typed this turn becomes a proposal (provenance.ts).
// - Write cap: past WRITE_CAP write calls in one turn, the rest go into one proposal (one confirm card).
// - A failed call changes nothing: anything it wrote first is reverted. A command that throws comes back as `crashed`.
// Results are data and codes, never sentences (Code rule 3).
import {
  CommandError,
  parseInput,
  toToolSchema,
  type Command,
  type CommandContext,
  type CommandRunner,
  type FailureCode,
  type FailureDetail,
  type FileChange,
  type JsonSchema,
} from '../../commands/index.ts';
import type { DataFs } from '../../store/fs-store.ts';
import { createUndoJournal, mergeChanges, revert, type UndoOutcome } from '../undo.ts';
import { numbersIn, untypedNumbers } from './provenance.ts';

/** Write calls one turn may make before the rest wait for Apply. */
export const WRITE_CAP = 20;

export type WriteTier = 'apply' | 'confirm';

/** A tool as the Messages API takes it (`Anthropic.Tool`): `strict` makes the model's input match the schema. */
export interface ToolDefinition {
  name: string;
  description: string;
  input_schema: JsonSchema;
  strict: true;
}

export interface WriteTool {
  readonly definition: ToolDefinition;
  readonly command: Command;
  readonly tier: WriteTier;
  /** The numbers the person must have typed for an `apply` call to run; every number in the input by default. */
  readonly numbers: (input: unknown) => number[];
}

export interface WriteToolOptions {
  tier: WriteTier;
  /** What the tool does, for the model (not shown to the person). */
  description: string;
  numbers?: (input: unknown) => number[];
}

/** Wrap a command as a write tool. Its schema comes from the command's zod schema, so it is strict. */
export function writeTool(command: Command, options: WriteToolOptions): WriteTool {
  const { name, input_schema } = toToolSchema(command);
  return {
    definition: { name, description: options.description, input_schema, strict: true },
    command,
    tier: options.tier,
    numbers: options.numbers ?? numbersIn,
  };
}

/** Why a call waits for Apply. */
export type ProposalReason = 'confirm_tier' | 'untyped_numbers' | 'write_cap';
/** A command that threw: something unexpected, not a code the command chose. Nothing it wrote is kept. */
export const CRASHED = 'crashed';
export type ToolFailureCode = FailureCode | typeof CRASHED;

export type ToolOutcome =
  /** Ran. `action` is the Undo id (null when nothing changed); `value` is the command's own result. */
  | { status: 'applied'; action: string | null; value: unknown; files: string[] }
  /** Waits for Apply. `untyped`: the numbers the person didn't type, for `untyped_numbers`. */
  | { status: 'proposed'; proposal: string; reason: ProposalReason; untyped?: number[] }
  | { status: 'failed'; code: ToolFailureCode; detail?: FailureDetail };

/** Applying a proposal: one action for all its calls, or the first failure (`call` is its index) with nothing kept. */
export type ApplyOutcome =
  | { status: 'applied'; action: string | null; values: unknown[]; files: string[] }
  | { status: 'failed'; code: ToolFailureCode; detail?: FailureDetail; call?: number };

interface ProposedCall {
  tool: WriteTool;
  input: unknown;
}
/** What a confirm card holds: the calls to run on Apply, in order. */
export interface Proposal {
  id: string;
  reason: ProposalReason;
  calls: { tool: string; input: unknown }[];
}

export interface WriteTurn {
  /** Run (or propose) one write tool call from the model. */
  call(tool: WriteTool, raw: unknown): Promise<ToolOutcome>;
}

export interface AgentWrites {
  /** Start a turn: `text` is the person's message, the only place an `apply` call's numbers may come from. */
  beginTurn(text: string, ctx: CommandContext): WriteTurn;
  /** A pending proposal, for its confirm card; undefined once applied or dismissed. */
  proposal(id: string): Proposal | undefined;
  /** The person tapped Apply: run every call in the proposal, all or nothing. */
  apply(id: string): Promise<ApplyOutcome>;
  /** The person tapped Not now: drop the proposal. */
  dismiss(id: string): void;
  /** The person tapped Undo on an action. */
  undo(id: string): Promise<UndoOutcome>;
}

type RunOutcome =
  { ok: true; value: unknown; wrote: FileChange[] } | { ok: false; code: ToolFailureCode; detail?: FailureDetail };

/**
 * The AI coach's writes over one data folder. `runner` must run over `fs` (createCommandRunner(fs, …)); Undo
 * reads and writes `fs` directly. Calls, Apply and Undo run one at a time.
 */
export function createAgentWrites(runner: CommandRunner, fs: DataFs): AgentWrites {
  const journal = createUndoJournal(fs);
  const proposals = new Map<string, { reason: ProposalReason; ctx: CommandContext; calls: ProposedCall[] }>();
  let nextProposal = 1;
  let queue: Promise<unknown> = Promise.resolve();
  const serial = <T>(work: () => Promise<T>): Promise<T> => {
    const result = queue.then(work);
    queue = result.catch(() => {});
    return result;
  };

  /** Run one command; on any failure revert what it wrote, so a failed call leaves the files as they were. */
  const runOne = async (tool: WriteTool, ctx: CommandContext, input: unknown): Promise<RunOutcome> => {
    try {
      const result = await runner.run(tool.command, ctx, input);
      if (result.ok) return { ok: true, value: result.value, wrote: result.wrote };
      await revert(fs, result.wrote);
      return result.detail ? { ok: false, code: result.code, detail: result.detail } : { ok: false, code: result.code };
    } catch (error) {
      if (error instanceof CommandError) await revert(fs, error.wrote);
      return { ok: false, code: CRASHED };
    }
  };

  const propose = (reason: ProposalReason, ctx: CommandContext, calls: ProposedCall[]) => {
    const id = `p${nextProposal++}`;
    proposals.set(id, { reason, ctx, calls });
    return id;
  };

  const applyCalls = async (ctx: CommandContext, calls: ProposedCall[]): Promise<ApplyOutcome> => {
    const wrote: FileChange[] = [];
    const values: unknown[] = [];
    for (const [index, call] of calls.entries()) {
      const outcome = await runOne(call.tool, ctx, call.input);
      if (!outcome.ok) {
        await revert(fs, wrote);
        const { code, detail } = outcome;
        return detail ? { status: 'failed', code, detail, call: index } : { status: 'failed', code, call: index };
      }
      wrote.push(...outcome.wrote);
      values.push(outcome.value);
    }
    return { status: 'applied', action: journal.record(wrote), values, files: filesOf(mergeChanges(wrote)) };
  };

  const beginTurn = (text: string, ctx: CommandContext): WriteTurn => {
    let writes = 0;
    let overflow: string | null = null;
    const call = async (tool: WriteTool, raw: unknown): Promise<ToolOutcome> => {
      const parsed = parseInput(tool.command, raw);
      if (!parsed.ok) return { status: 'failed', code: parsed.code, ...(parsed.detail && { detail: parsed.detail }) };
      writes += 1;
      if (writes > WRITE_CAP) {
        if (overflow === null) overflow = propose('write_cap', ctx, []);
        proposals.get(overflow)?.calls.push({ tool, input: raw });
        return { status: 'proposed', proposal: overflow, reason: 'write_cap' };
      }
      if (tool.tier === 'confirm') {
        return {
          status: 'proposed',
          proposal: propose('confirm_tier', ctx, [{ tool, input: raw }]),
          reason: 'confirm_tier',
        };
      }
      const untyped = untypedNumbers(tool.numbers(parsed.input), text);
      if (untyped.length > 0) {
        const proposal = propose('untyped_numbers', ctx, [{ tool, input: raw }]);
        return { status: 'proposed', proposal, reason: 'untyped_numbers', untyped };
      }
      const outcome = await runOne(tool, ctx, raw);
      if (!outcome.ok)
        return { status: 'failed', code: outcome.code, ...(outcome.detail && { detail: outcome.detail }) };
      const action = journal.record(outcome.wrote);
      return { status: 'applied', action, value: outcome.value, files: filesOf(mergeChanges(outcome.wrote)) };
    };
    return { call: (tool, raw) => serial(() => call(tool, raw)) };
  };

  return {
    beginTurn,
    proposal: id => {
      const found = proposals.get(id);
      if (!found) return undefined;
      return {
        id,
        reason: found.reason,
        calls: found.calls.map(c => ({ tool: c.tool.definition.name, input: c.input })),
      };
    },
    apply: id =>
      serial(async () => {
        const found = proposals.get(id);
        if (!found) return { status: 'failed', code: 'not_found' };
        const outcome = await applyCalls(found.ctx, found.calls);
        // A failed Apply keeps the card, so the person can try again (after a stale file reloads, say).
        if (outcome.status === 'applied') proposals.delete(id);
        return outcome;
      }),
    dismiss: id => void proposals.delete(id),
    undo: id => serial(() => journal.undo(id)),
  };
}

const filesOf = (changes: FileChange[]) => [...new Set(changes.map(c => c.path))];
