// What "today" should show: the day in progress or planned, else the next session of the split.
import { parseProgram, type Program, type ProgramSession } from './program.ts';
import { isCardioOnlyLog } from './parse-log.ts';
import { addDays } from './dates.ts';
import { plannedDates } from './session.ts';
import { defaultKg } from './templates.ts';
import type { Logs } from './types.ts';

/** Every planned exercise has all its planned sets logged. */
export function isComplete(log: Logs[string] | undefined): boolean {
  if (!log || !log.plan.length) return false;
  return log.plan.every(p => (log.actual.find(a => a.exercise === p.exercise)?.sets.length ?? 0) >= p.sets.length);
}

/** The sessions in the order they come round: the rotation (a session may appear more than once), else the session order. */
export function rotationList(program: Program): ProgramSession[] {
  const find = (entry: string) =>
    program.sessions.find(s => s.name.toLowerCase() === entry.trim().toLowerCase()) ??
    program.sessions.find(s => entry.trim().toLowerCase().startsWith(s.name.toLowerCase()));
  const order = program.rotation.map(find).filter(Boolean) as ProgramSession[];
  return order.length ? order : program.sessions;
}

/** `status: done`, quoted or not. */
const isDone = (status: string | null | undefined) => (status ?? '').replace(/^(["'])(.*)\1$/, '$2').trim() === 'done';

/**
 * Sessions of the days that count for the rotation, oldest first: `status: done` with at least one set logged.
 * The coach plugin counts the same days (its `isLifting`), so the app and the coach agree on what is next.
 * Logging a set marks the day done (`lib/log-set.ts`), so a day in progress counts from its first set.
 */
export function startedHistory(logs: Logs, program?: Program): string[] {
  return Object.keys(logs)
    .sort()
    .filter(d => isDone(logs[d]?.status) && (logs[d]?.actual.some(a => a.sets.length) ?? false))
    .map(d => (program ? currentName(program, logs[d]!.session, d) : logs[d]!.session));
}

/**
 * A session name logged on `date` as it is now, so days logged before a rename still count (#915). The renames apply in
 * order. A name the split has again (a new session took it) only counts as the old one up to the day of the rename.
 * With no `date`, only names the split no longer has are translated.
 */
export function currentName(program: Program, name: string, date = '9999-12-31'): string {
  const same = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase();
  return (program.renamed ?? []).reduce(
    (now, r) => (same(now, r.from) && (date <= r.on || !program.sessions.some(s => same(s.name, now))) ? r.to : now),
    name,
  );
}

/**
 * The rotation index of the session that is due ("bump, don't skip"). The first session is due at the start.
 * Walking the counted sessions oldest first:
 * - the due session done: due moves to the next session in the rotation that was not done out of turn since it
 *   became due, then the out-of-turn set is emptied. If every other session was done out of turn (a whole cycle),
 *   due moves to the session right after the one just done, so it is never the session just done;
 * - another session in the rotation done: it joins the out-of-turn set, and the due session stays due;
 * - a session outside the rotation (a one-off or an activity): nothing.
 * Names compare case-insensitively.
 */
export function dueIndex(list: ProgramSession[], history: string[]): number {
  const n = list.length;
  if (!n) return 0;
  const name = (i: number) => list[i]!.name.toLowerCase();
  const inRotation = new Set(list.map(s => s.name.toLowerCase()));
  let due = 0;
  let outOfTurn = new Set<string>();
  for (const raw of history) {
    const done = raw.trim().toLowerCase();
    if (!inRotation.has(done)) continue;
    if (done !== name(due)) {
      outOfTurn.add(done);
      continue;
    }
    let moved = (due + 1) % n;
    for (let k = 1; k < n; k++) {
      const i = (due + k) % n;
      if (!outOfTurn.has(name(i))) {
        moved = i;
        break;
      }
    }
    due = moved;
    outOfTurn = new Set();
  }
  return due;
}

/** The session that is up next, after the history and any sessions still to be counted (today's planned one). */
export function nextUp(program: Program, logs: Logs, counting: string[] = []): ProgramSession | null {
  const list = rotationList(program);
  if (!list.length) return null;
  const done = [...startedHistory(logs, program), ...counting.map(name => currentName(program, name))];
  return list[dueIndex(list, done)] ?? null;
}

const SETS = /(\d+)\s*[x×]\s*(\d+)(?:\s*[–-]\s*(\d+))?/i;

/** The planned log text for a session: the last weight used for each exercise, else a placeholder. */
export function planText(session: ProgramSession, logs: Logs, date: string): string {
  const lines: string[] = [];
  for (const k of session.sections.flatMap(s => s.slots)) {
    const m = k.sets.match(SETS);
    const n = m ? Number(m[1]) : 3;
    const reps = m ? (m[3] ? `${m[2]}-${m[3]}` : m[2]!) : '8-12';
    let load: string | null = null;
    for (const d of Object.keys(logs).sort().reverse()) {
      const set = logs[d]?.actual.find(a => a.exercise === k.exercise)?.sets[0];
      if (set) {
        load = set.load;
        break;
      }
    }
    const kg = load ?? ((defaultKg(k.exercise) ?? 20) > 0 ? String(defaultKg(k.exercise) ?? 20) : 'BW');
    lines.push(`- ${k.exercise}: ${Array.from({ length: n }, () => `${kg} x ${reps}`).join(', ')}`);
  }
  return `---\ndate: ${date}\nsession: ${session.name}\nstatus: planned\n---\n\n## Plan\n${lines.join('\n')}\n`;
}

/** Until this local hour, a workout left unfinished yesterday is still the one in progress (it ran past midnight). */
export const GRACE_HOUR = 5;

/**
 * A workout started on an earlier date and left unfinished (#762): it is not "today", so nothing is logged on it from
 * Train. Logs carry a date, not a time, so the only grace for a session running past midnight is by the clock: until
 * `GRACE_HOUR` the day before still counts. `hour` defaults to after the grace, i.e. no grace.
 */
export function isAbandoned(logs: Logs, d: string, today: string, hour: number = GRACE_HOUR): boolean {
  const log = logs[d];
  if (!log || d >= today || isComplete(log) || !log.actual.some(a => a.sets.length)) return false;
  return !(hour < GRACE_HOUR && d === addDays(today, -1));
}

/** The planned days, newest last, without the abandoned one: the days Train may show and log on. */
export function activeDates(logs: Logs, today: string, hour: number = GRACE_HOUR): string[] {
  return plannedDates(logs, today).filter(d => !isAbandoned(logs, d, today, hour));
}

/**
 * A new day to create, or null. Only when nothing is active: no planned day, or the newest one is
 * finished, or started on an earlier date (#762: a half-finished day is not today, and a set logged now must not land
 * on its old date). A day in progress today, finished today, or planned and never started stays on screen.
 */
export function planNext(
  logs: Logs,
  programMd: string | null,
  today: string,
  hour: number = GRACE_HOUR,
): { date: string; text: string } | null {
  // A day with only activities does not hold the session back: the plan goes on it (`planOverCardio`).
  if (!programMd || (logs[today] && !isCardioOnlyLog(logs[today]))) return null;
  const newest = activeDates(logs, today, hour).at(-1);
  if (newest && !isComplete(logs[newest])) return null;
  const program = parseProgram(programMd);
  if (program.status !== 'active') return null; // paused or ended: Today does not plan from it
  // An abandoned day does not advance the rotation: its session is offered again (the coach plugin still counts it).
  const abandoned = plannedDates(logs, today)
    .filter(d => isAbandoned(logs, d, today, hour))
    .at(-1);
  const counted =
    abandoned && (!newest || abandoned > newest)
      ? Object.fromEntries(Object.entries(logs).filter(([d]) => d !== abandoned))
      : logs;
  const next = nextUp(program, counted);
  if (!next || !next.sections.some(s => s.slots.length)) return null;
  return { date: today, text: planText(next, logs, today) };
}
