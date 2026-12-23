// Write tools (#120): a command from lib/commands turned into an AI coach tool, and the guards around every call.
//
// - Tier: `apply` tools run at once and return an action the person can Undo (sets, bodyweight, measurements,
//   profile details); `confirm` tools return a proposal that runs only when the person taps Apply (structure and
//   deletes).
// - Your numbers only: an `apply` call whose numbers weren't all typed this turn becomes a proposal (provenance.ts).
// - Right field: a typed number the phrase gives one role (load or reps) but the input puts in the other
//   ("60 for 8" sent as 8 kg for 60 reps) also becomes a proposal (`swapped_numbers`).
// - Write cap: past WRITE_CAP write calls in one turn, the rest go into one proposal (one confirm card).
// - A failed call changes nothing: anything it wrote first is reverted. A command that throws comes back as `crashed`;
//   one whose write can't be reverted (the file changed in between) comes back as `partial_write`.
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
import { createUndoJournal, mergeChanges, revert, type UndoJournal, type UndoOutcome } from '../undo.ts';
import { numbersIn, swappedRoles, untypedNumbers } from './provenance.ts';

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
  /** Its confirm card is in the danger style: it deletes something (a split, an exercise). */
  readonly destructive: boolean;
  /** The numbers the person must have typed for an `apply` call to run; every number in the input by default. */
  readonly numbers: (input: unknown) => number[];
}

export interface WriteToolOptions {
  tier: WriteTier;
  /** What the tool does, for the model (not shown to the person). */
  description: string;
  /** Deletes something: its confirm card is in the danger style (#129). Default false. */
  destructive?: boolean;
  numbers?: (input: unknown) => number[];
}

/** Wrap a command as a write tool. Its schema comes from the command's zod schema, so it is strict. */
export function writeTool(command: Command, options: WriteToolOptions): WriteTool {
  const { name, input_schema } = toToolSchema(command);
  return {
    definition: { name, description: options.description, input_schema, strict: true },
    command,
    tier: options.tier,
    destructive: options.destructive ?? false,
    numbers: options.numbers ?? numbersIn,
  };
}

/** Why a call waits for Apply. */
export type ProposalReason = 'confirm_tier' | 'untyped_numbers' | 'swapped_numbers' | 'write_cap';
/** A command that threw: something unexpected, not a code the command chose. Nothing it wrote is kept. */
export const CRASHED = 'crashed';
/**
 * The call failed, and part of what it wrote could not be taken back: the file changed elsewhere (a screen, sync)
 * in between, and that change wins. `detail.path` is the file to check.
 */
export const PARTIAL_WRITE = 'partial_write';
export type ToolFailureCode = FailureCode | typeof CRASHED | typeof PARTIAL_WRITE;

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

/** `changed`: the guard said what the person was shown no longer holds, so nothing ran and the proposal still waits. */
export type ApplyAttempt = ApplyOutcome | { status: 'changed' };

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
  /**
   * The person tapped Apply: run every call in the proposal, all or nothing. `guard` runs first, inside the same
   * serial step as the calls, so nothing else writes between the check and the write; false means `changed`.
   */
  apply(id: string, guard?: () => Promise<boolean>): Promise<ApplyAttempt>;
  /** The person tapped Not now: drop the proposal. */
  dismiss(id: string): void;
  /** The person tapped Undo on an action. */
  undo(id: string): Promise<UndoOutcome>;
}

type Failure = { ok: false; code: ToolFailureCode; detail?: FailureDetail };
type RunOutcome = { ok: true; value: unknown; wrote: FileChange[] } | Failure;
type StoredProposal = { reason: ProposalReason; ctx: CommandContext; calls: ProposedCall[] };

/** What a turn, Apply and Undo share over one data folder. */
interface Core {
  runner: CommandRunner;
  fs: DataFs;
  journal: UndoJournal;
  proposals: Map<string, StoredProposal>;
  propose(reason: ProposalReason, ctx: CommandContext, calls: ProposedCall[]): string;
}

const failure = (code: ToolFailureCode, detail?: FailureDetail): Failure =>
  detail ? { ok: false, code, detail } : { ok: false, code };

/** Take back what a failed call wrote, and report the failure; `partial_write` if a file changed in between. */
async function rollback(fs: DataFs, wrote: FileChange[], cause: Failure): Promise<Failure> {
  const reverted = await revert(fs, wrote);
  return reverted.ok ? cause : failure(PARTIAL_WRITE, { path: reverted.path });
}

/** Run one command; on any failure revert what it wrote, so a failed call leaves the files as they were. */
async function runOne(core: Core, tool: WriteTool, ctx: CommandContext, input: unknown): Promise<RunOutcome> {
  try {
    const result = await core.runner.run(tool.command, ctx, input);
    if (result.ok) return { ok: true, value: result.value, wrote: result.wrote };
    return rollback(core.fs, result.wrote, failure(result.code, result.detail));
  } catch (error) {
    return rollback(core.fs, error instanceof CommandError ? error.wrote : [], failure(CRASHED));
  }
}

/** Run a proposal's calls in order as one action; the first failure takes back everything before it. */
async function applyCalls(core: Core, ctx: CommandContext, calls: ProposedCall[]): Promise<ApplyOutcome> {
  const wrote: FileChange[] = [];
  const values: unknown[] = [];
  for (const [index, call] of calls.entries()) {
    const outcome = await runOne(core, call.tool, ctx, call.input);
    if (!outcome.ok) {
      const { code, detail } = await rollback(core.fs, wrote, outcome);
      return detail ? { status: 'failed', code, detail, call: index } : { status: 'failed', code, call: index };
    }
    wrote.push(...outcome.wrote);
    values.push(outcome.value);
  }
  return { status: 'applied', action: core.journal.record(wrote), values, files: filesOf(wrote) };
}

const failed = ({ code, detail }: Failure): ToolOutcome =>
  detail ? { status: 'failed', code, detail } : { status: 'failed', code };

/** One turn's calls: counts writes for the cap and checks an `apply` call's numbers against `text`. */
function createTurn(
  core: Core,
  text: string,
  ctx: CommandContext,
): (tool: WriteTool, raw: unknown) => Promise<ToolOutcome> {
  let writes = 0;
  let overflow: string | null = null;
  /** The turn's write-cap card; a new one if the person already applied or dismissed the last. */
  const overflowCard = () => {
    if (overflow === null || !core.proposals.has(overflow)) overflow = core.propose('write_cap', ctx, []);
    return overflow;
  };
  return async (tool, raw) => {
    const parsed = parseInput(tool.command, raw);
    if (!parsed.ok) return failed(parsed);
    writes += 1;
    if (writes > WRITE_CAP) {
      const proposal = overflowCard();
      core.proposals.get(proposal)?.calls.push({ tool, input: raw });
      return { status: 'proposed', proposal, reason: 'write_cap' };
    }
    if (tool.tier === 'confirm') {
      return {
        status: 'proposed',
        proposal: core.propose('confirm_tier', ctx, [{ tool, input: raw }]),
        reason: 'confirm_tier',
      };
    }
    const untyped = untypedNumbers(tool.numbers(parsed.input), text);
    if (untyped.length > 0) {
      const proposal = core.propose('untyped_numbers', ctx, [{ tool, input: raw }]);
      return { status: 'proposed', proposal, reason: 'untyped_numbers', untyped };
    }
    if (swappedRoles(parsed.input, text)) {
      const proposal = core.propose('swapped_numbers', ctx, [{ tool, input: raw }]);
      return { status: 'proposed', proposal, reason: 'swapped_numbers' };
    }
    const outcome = await runOne(core, tool, ctx, raw);
    if (!outcome.ok) return failed(outcome);
    return {
      status: 'applied',
      action: core.journal.record(outcome.wrote),
      value: outcome.value,
      files: filesOf(outcome.wrote),
    };
  };
}

/** Runs work one at a time, in the order asked. */
function serializer() {
  let queue: Promise<unknown> = Promise.resolve();
  return <T>(work: () => Promise<T>): Promise<T> => {
    const result = queue.then(work);
    queue = result.catch(() => undefined);
    return result;
  };
}

/**
 * The AI coach's writes over one data folder. `runner` must run over `fs` (createCommandRunner(fs, …)); Undo
 * reads and writes `fs` directly. Calls, Apply and Undo run one at a time.
 */
export function createAgentWrites(runner: CommandRunner, fs: DataFs): AgentWrites {
  const proposals = new Map<string, StoredProposal>();
  let nextProposal = 1;
  const propose = (reason: ProposalReason, ctx: CommandContext, calls: ProposedCall[]) => {
    const id = `p${nextProposal++}`;
    proposals.set(id, { reason, ctx, calls });
    return id;
  };
  const core: Core = { runner, fs, journal: createUndoJournal(fs), proposals, propose };
  const serial = serializer();
  return {
    beginTurn: (text, ctx) => {
      const call = createTurn(core, text, ctx);
      return { call: (tool, raw) => serial(() => call(tool, raw)) };
    },
    proposal: id => {
      const found = proposals.get(id);
      const calls = found?.calls.map(c => ({ tool: c.tool.definition.name, input: c.input }));
      return found && calls && { id, reason: found.reason, calls };
    },
    apply: (id, guard) =>
      serial(async () => {
        const found = proposals.get(id);
        if (!found) return { status: 'failed', code: 'not_found' };
        if (guard && !(await guard())) return { status: 'changed' };
        const outcome = await applyCalls(core, found.ctx, found.calls);
        // A failed Apply keeps the card here; the loop (loop.ts) dismisses it once it has told Claude, so a card that
        // half rolled back (`partial_write`) is never applied twice.
        if (outcome.status === 'applied') proposals.delete(id);
        return outcome;
      }),
    dismiss: id => void proposals.delete(id),
    undo: id => serial(() => core.journal.undo(id)),
  };
}

/** The files a write changed, once each (a file written back to its old text doesn't count). */
const filesOf = (changes: FileChange[]) => mergeChanges(changes).map(c => c.path);
