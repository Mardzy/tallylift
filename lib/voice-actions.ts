// What a voice workout does with a command (#1029): read, write or ask. Returns codes and values; the screen words them.
// A set is written by the same command the AI coach uses, so it is the set Train would log.
import { parseInput } from './commands/define.ts';
import { logSets } from './commands/sets.ts';
import type { WritableStore } from './store/fs-store.ts';
import { showLoad, storeLoad, type Units } from './units.ts';
import { unusualEntry } from './unusual-entry.ts';
import { voiceDay, type VoiceDay } from './voice-next.ts';
import type { VoiceCommand } from './voice-phrases.ts';

/** The clock, passed in. */
export interface VoiceClock {
  today: string;
  hour: number;
  /** The exercises of a day marked done on this device. */
  doneByHand?: (date: string) => readonly string[];
}

export async function readVoiceDay(store: WritableStore, { today, hour, doneByHand }: VoiceClock): Promise<VoiceDay> {
  const athlete = await store.defaultAthlete();
  const logs = await store.readLogs(athlete);
  return voiceDay(logs, await store.readExerciseNames(), today, hour, doneByHand);
}

/** A set as said, with the weight filled in. */
export interface SaidSet {
  date: string;
  exercise: string;
  load: string;
  /** What `load` is in: the person's units when said, kg when it is the weight that was due. */
  units: Units;
  reps: number;
}

/** The set the last save wrote, so it can be undone. `load` is as stored (kg). */
export interface WrittenSet {
  date: string;
  exercise: string;
  index: number;
  load: string;
  reps: string;
}

export interface VoiceMemory {
  /** A set waiting for a yes. */
  pending: SaidSet | null;
  written: WrittenSet | null;
}

export type VoiceResult =
  /** Say the set that is due (or why there is none). */
  | { code: 'prompt'; day: VoiceDay }
  | { code: 'logged'; load: string; reps: number; day: VoiceDay }
  | { code: 'undone'; day: VoiceDay }
  /** The sets of last time, as "80 × 8". */
  | { code: 'last'; sets: string[] }
  | { code: 'unusual'; load: string; reps: number }
  /** A number was heard but not taken: a unit that is not the person's, 0 reps, or "10 x 8", "1,000 for 8". */
  | { code: 'wrong-unit' | 'zero-reps' | 'unclear-numbers' }
  | { code: 'dropped' | 'not-understood' | 'nothing-to-undo' | 'need-load' | 'failed' };

export interface VoiceOutcome {
  result: VoiceResult;
  memory: VoiceMemory;
}

interface Context {
  store: WritableStore;
  units: Units;
  clock: VoiceClock;
  memory: VoiceMemory;
}

async function save({ store, clock, memory }: Context, set: SaidSet): Promise<VoiceOutcome> {
  const bodyweight = /^BW/i.test(set.load);
  const load = Number(set.load.replace(/^BW/i, '') || 0);
  const failed: VoiceOutcome = { result: { code: 'failed' }, memory: { ...memory, pending: null } };
  const parsed = parseInput(logSets, {
    date: set.date,
    exercise: set.exercise,
    sets: [{ reps: set.reps, ...(bodyweight ? { bodyweight, ...(load && { load }) } : { load }) }],
  });
  if (!parsed.ok) return failed;
  const ctx = { athlete: await store.defaultAthlete(), units: set.units, today: clock.today };
  const done = await logSets.run(store, ctx, parsed.input);
  if (!done.ok) return failed;
  // Undo checks the set against the file, so take the weight as the command wrote it ("BW+0" is written "BW").
  const logs = await store.readLogs(ctx.athlete);
  const index = done.value.first - 1;
  const { exercise } = done.value;
  const there = logs[set.date]?.actual.filter(a => a.exercise === exercise).flatMap(a => a.sets)[index];
  const stored = there?.load ?? storeLoad(set.load, set.units);
  const written = { date: set.date, exercise, index, load: stored, reps: String(set.reps) };
  const day = await readVoiceDay(store, clock);
  return { result: { code: 'logged', load: stored, reps: set.reps, day }, memory: { pending: null, written } };
}

async function undo({ store, clock, memory }: Context): Promise<VoiceOutcome> {
  const { written } = memory;
  if (!written) return { result: { code: 'nothing-to-undo' }, memory: { pending: null, written } };
  const { date, exercise, index, load, reps } = written;
  await store.updateSet(await store.defaultAthlete(), date, exercise, index, null, { load, reps });
  const day = await readVoiceDay(store, clock);
  return { result: { code: 'undone', day }, memory: { pending: null, written: null } };
}

async function logSaid(context: Context, command: Extract<VoiceCommand, { kind: 'set' }>): Promise<VoiceOutcome> {
  const { store, units, clock, memory } = context;
  const dropped = { ...memory, pending: null };
  const day = await readVoiceDay(store, clock);
  if (day.state !== 'open') return { result: { code: 'prompt', day }, memory: dropped };
  const due = day.next.load.replace(/\s+/g, '');
  // The weight that is due goes back to the file as it was: kg to lb and back would turn 80 into 80.01.
  const asDue = command.load === undefined || command.load === showLoad(due, units);
  const load = asDue ? due : command.load!;
  if (!load) return { result: { code: 'need-load' }, memory: dropped };
  const set = {
    date: day.date,
    exercise: day.next.row.id,
    load,
    units: asDue ? 'metric' : units,
    reps: command.reps,
  } as const;
  const stored = storeLoad(load, set.units);
  // Past the unusual limits a set is asked about, never refused (#755).
  if (unusualEntry(stored, String(set.reps))) {
    return { result: { code: 'unusual', load: stored, reps: set.reps }, memory: { ...memory, pending: set } };
  }
  return save(context, set);
}

/** Carry out one command. Only a yes saves a pending set; anything else drops the question. */
export async function carryOut(context: Context, command: VoiceCommand): Promise<VoiceOutcome> {
  const { store, clock, memory } = context;
  const dropped = { ...memory, pending: null };
  const unheard = { unit: 'wrong-unit', zero: 'zero-reps', numbers: 'unclear-numbers' } as const;
  const only = (result: VoiceResult): VoiceOutcome => ({ result, memory: dropped });
  switch (command.kind) {
    case 'yes':
      return memory.pending ? save(context, memory.pending) : only({ code: 'not-understood' });
    case 'no':
      return only({ code: memory.pending ? 'dropped' : 'not-understood' });
    case 'unknown':
      return only({ code: command.why ? unheard[command.why] : 'not-understood' });
    case 'undo':
      return undo(context);
    case 'set':
      return logSaid(context, command);
    default: {
      const day = await readVoiceDay(store, clock);
      if (command.kind === 'last' && day.state === 'open') return only({ code: 'last', sets: day.next.row.previous });
      return only({ code: 'prompt', day });
    }
  }
}
