// What "today" should show: the day in progress or planned, else the next session of the split.
import { parseProgram, type Program, type ProgramSession } from "./program.ts";
import { plannedDates } from "./session.ts";
import { defaultKg } from "./templates.ts";
import type { Logs } from "./types.ts";

/** Every planned exercise has all its planned sets logged. */
export function isComplete(log: Logs[string] | undefined): boolean {
  if (!log || !log.plan.length) return false;
  return log.plan.every((p) => (log.actual.find((a) => a.exercise === p.exercise)?.sets.length ?? 0) >= p.sets.length);
}

/** The sessions in the order they come round: the rotation (a session may appear more than once), else the session order. */
export function rotationList(program: Program): ProgramSession[] {
  const find = (entry: string) => program.sessions.find((s) => s.name.toLowerCase() === entry.trim().toLowerCase()) ?? program.sessions.find((s) => entry.trim().toLowerCase().startsWith(s.name.toLowerCase()));
  const order = program.rotation.map(find).filter(Boolean) as ProgramSession[];
  return order.length ? order : program.sessions;
}

/** `status: done`, quoted or not. */
const isDone = (status: string | null | undefined) => (status ?? "").replace(/^(["'])(.*)\1$/, "$2").trim() === "done";

/**
 * Sessions of the days that count for the rotation, oldest first: `status: done` with at least one set logged.
 * The coach plugin counts the same days (its `isLifting`), so the app and the coach agree on what is next.
 * Logging a set marks the day done (`lib/log-set.ts`), so a day in progress counts from its first set.
 */
export function startedHistory(logs: Logs): string[] {
  return Object.keys(logs).sort().filter((d) => isDone(logs[d]?.status) && (logs[d]?.actual.some((a) => a.sets.length) ?? false)).map((d) => logs[d]!.session);
}

/**
 * Where you are in the rotation. Each session done moves the pointer to that session's next place in the
 * rotation (looking forward and wrapping round), so doing a session out of order, repeating one or stepping
 * back simply puts the pointer at that session. A session that is not in the rotation (a one-off) is ignored.
 */
export function pointer(list: ProgramSession[], history: string[]): number {
  let p = -1;
  for (const h of history) {
    for (let k = 1; k <= list.length; k++) {
      const i = (p + k + list.length) % list.length;
      if (list[i]!.name.toLowerCase() === h.trim().toLowerCase()) { p = i; break; }
    }
  }
  return p;
}

/** The session that is up next, after the history and any sessions still to be counted (today's planned one). */
export function nextUp(program: Program, logs: Logs, counting: string[] = []): ProgramSession | null {
  const list = rotationList(program);
  if (!list.length) return null;
  return list[(pointer(list, [...startedHistory(logs), ...counting]) + 1) % list.length] ?? null;
}

const SETS = /(\d+)\s*[x×]\s*(\d+)(?:\s*[–-]\s*(\d+))?/i;

/** The planned log text for a session: the last weight used for each exercise, else a placeholder. */
export function planText(session: ProgramSession, logs: Logs, date: string): string {
  const lines: string[] = [];
  for (const k of session.sections.flatMap((s) => s.slots)) {
    const m = k.sets.match(SETS);
    const n = m ? Number(m[1]) : 3;
    const reps = m ? (m[3] ? `${m[2]}-${m[3]}` : m[2]!) : "8-12";
    let load: string | null = null;
    for (const d of Object.keys(logs).sort().reverse()) {
      const set = logs[d]?.actual.find((a) => a.exercise === k.exercise)?.sets[0];
      if (set) { load = set.load; break; }
    }
    const kg = load ?? ((defaultKg(k.exercise) ?? 20) > 0 ? String(defaultKg(k.exercise) ?? 20) : "BW");
    lines.push(`- ${k.exercise}: ${Array.from({ length: n }, () => `${kg} x ${reps}`).join(", ")}`);
  }
  return `---\ndate: ${date}\nsession: ${session.name}\nstatus: planned\n---\n\n## Plan\n${lines.join("\n")}\n`;
}

/**
 * A new day to create, or null. Only when nothing is active: no planned day, or the newest one is
 * finished and from an earlier date. A day still in progress, or finished today, stays on screen.
 */
export function planNext(logs: Logs, programMd: string | null, today: string): { date: string; text: string } | null {
  if (!programMd || logs[today]) return null;
  const newest = plannedDates(logs).at(-1);
  if (newest && !isComplete(logs[newest])) return null;
  const program = parseProgram(programMd);
  if (program.status !== "active") return null; // paused or ended: Today does not plan from it
  const next = nextUp(program, logs);
  if (!next || !next.sections.some((s) => s.slots.length)) return null;
  return { date: today, text: planText(next, logs, today) };
}
