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

/** The session after the last one done, following the rotation (or the session order when there is none). */
export function nextSession(program: Program, lastName: string | null): ProgramSession | null {
  if (!program.sessions.length) return null;
  const find = (entry: string) => program.sessions.find((s) => s.name.toLowerCase() === entry.trim().toLowerCase()) ?? program.sessions.find((s) => entry.trim().toLowerCase().startsWith(s.name.toLowerCase()));
  const order = (program.rotation.map(find).filter(Boolean) as ProgramSession[]);
  const list = order.length ? order : program.sessions;
  const i = lastName ? list.findIndex((s) => s.name.toLowerCase() === lastName.toLowerCase()) : -1;
  return list[(i + 1) % list.length] ?? null;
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
  const days = plannedDates(logs);
  const newest = days.at(-1);
  if (newest && !isComplete(logs[newest]) ) return null;
  const program = parseProgram(programMd);
  const next = nextSession(program, newest ? (logs[newest]?.session ?? null) : null);
  if (!next || !next.sections.some((s) => s.slots.length)) return null;
  return { date: today, text: planText(next, logs, today) };
}
