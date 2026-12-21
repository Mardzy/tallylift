// The command shape both the screens and the chat agent use to change data (#119, epic #117).
//
// A command is a strict zod schema of plain values in the person's units, and a `run` that converts to kg and cm
// (lib/units.ts) and calls the store. The same schema validates a form and becomes the agent tool's JSON schema, so
// the two can never disagree. Results are codes (codes.ts), never sentences.
import { z } from 'zod';
import { createFsStore, StaleLogError, type DataFs, type WritableStore } from '../store/fs-store.ts';
import type { ExerciseNames } from '../types.ts';
import type { Units } from '../units.ts';
import type { CommandCode, CommandDetail, InputIssue } from './codes.ts';
import { recordingFs, type FileChange } from './recording-fs.ts';

/** Everything a command needs besides the store, so it is pure apart from the store. */
export interface CommandContext {
  athlete: string;
  units: Units;
  /** yyyy-mm-dd, passed in so no command reads the clock. */
  today: string;
}

export type CommandFailure = { ok: false; code: CommandCode; detail?: CommandDetail };
/** What `run` returns: a value, or a code. */
export type CommandOutcome<T> = { ok: true; value: T } | CommandFailure;
/** What a caller gets: the outcome, plus on success every file the command changed (for the chat's undo, #120). */
export type CommandResult<T> = { ok: true; value: T; wrote: FileChange[] } | CommandFailure;

/** A command's input schema: always a strict object, so extra keys are refused (and `additionalProperties: false`). */
export type CommandInput = z.ZodObject<z.ZodRawShape, z.core.$strict>;

export interface Command<S extends CommandInput = CommandInput, T = unknown> {
  /** Also the agent tool's name: letters, digits, `_` and `-`, at most 64. */
  readonly name: string;
  readonly input: S;
  run(store: WritableStore, ctx: CommandContext, input: z.output<S>): Promise<CommandOutcome<T>>;
}

const TOOL_NAME = /^[a-zA-Z0-9_-]{1,64}$/;

export function defineCommand<S extends CommandInput, T>(command: Command<S, T>): Command<S, T> {
  if (!TOOL_NAME.test(command.name)) throw new Error(`command name not usable as a tool name: ${command.name}`);
  return command;
}

export const ok = <T>(value: T): CommandOutcome<T> => ({ ok: true, value });
export const fail = (code: CommandCode, detail?: CommandDetail): CommandFailure =>
  detail ? { ok: false, code, detail } : { ok: false, code };

const toIssue = (issue: z.core.$ZodIssue): InputIssue => {
  const path = issue.path.map(p => (typeof p === 'number' ? p : String(p)));
  return issue.code === 'unrecognized_keys' ? { path, code: issue.code, keys: issue.keys } : { path, code: issue.code };
};

/** Validate untyped input (a form, or the model's tool call) against a command's schema. */
export function parseInput<S extends CommandInput>(
  command: Command<S, unknown>,
  raw: unknown,
): { ok: true; input: z.output<S> } | CommandFailure {
  const parsed = command.input.safeParse(raw);
  return parsed.success
    ? { ok: true, input: parsed.data }
    : fail('invalid_input', { issues: parsed.error.issues.map(toIssue) });
}

export interface CommandRunner {
  /** The store commands write through. Read through it too, so both see the same files. */
  readonly store: WritableStore;
  /** Validate `raw`, run the command, and report what it wrote. Runs one at a time, so journals never mix. */
  run<S extends CommandInput, T>(command: Command<S, T>, ctx: CommandContext, raw: unknown): Promise<CommandResult<T>>;
}

/** A store over `fs` whose writes are recorded, and the one way to run commands against it. */
export function createCommandRunner(fs: DataFs, exercises: ExerciseNames): CommandRunner {
  const recorder = recordingFs(fs);
  const store = createFsStore(recorder, exercises);
  let queue: Promise<unknown> = Promise.resolve();
  const runOne = async <S extends CommandInput, T>(command: Command<S, T>, ctx: CommandContext, raw: unknown) => {
    const parsed = parseInput(command, raw);
    if (!parsed.ok) return parsed;
    const attempt = async (): Promise<CommandOutcome<T>> => {
      try {
        return await command.run(store, ctx, parsed.input);
      } catch (error) {
        if (error instanceof StaleLogError) return fail('stale', { path: error.path });
        throw error;
      }
    };
    recorder.begin();
    // Close the journal also when `run` throws, so the next command starts clean.
    const outcome = await attempt().catch((error: unknown) => {
      recorder.end();
      throw error;
    });
    const wrote = recorder.end();
    return outcome.ok ? { ...outcome, wrote } : outcome;
  };
  return {
    store,
    run: <S extends CommandInput, T>(command: Command<S, T>, ctx: CommandContext, raw: unknown) => {
      const result = queue.then(() => runOne(command, ctx, raw));
      queue = result.catch(() => {});
      return result;
    },
  };
}

/** A JSON schema object, as the agent's tool definitions carry it. */
export type JsonSchema = { [key: string]: unknown };

export interface ToolSchema {
  name: string;
  input_schema: JsonSchema;
}

/** Every object in the schema refuses extra keys; throws if one doesn't (a non-strict nested object). */
function assertClosed(node: unknown, at: string): void {
  if (Array.isArray(node)) return node.forEach((n, i) => assertClosed(n, `${at}/${i}`));
  if (typeof node !== 'object' || node === null) return;
  const schema = node as JsonSchema;
  if (schema.type === 'object' && schema.additionalProperties !== false) {
    throw new Error(`tool schema object at ${at || '/'} allows extra keys: use z.strictObject`);
  }
  for (const [key, value] of Object.entries(schema)) assertClosed(value, `${at}/${key}`);
}

/** The agent tool for a command: its name and its input schema as JSON schema (the input side of any defaults). */
export function toToolSchema(command: Command): ToolSchema {
  const schema: JsonSchema = { ...z.toJSONSchema(command.input, { io: 'input', unrepresentable: 'throw' }) };
  delete schema.$schema;
  assertClosed(schema, '');
  return { name: command.name, input_schema: schema };
}
