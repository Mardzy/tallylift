// Shared helpers for the plan engine tests (test/plan-*.test.ts). Pure data: no clock, no files.
import { nextUp, planNext } from '../lib/active.ts';
import { parseLog } from '../lib/parse-log.ts';
import { parseProgram } from '../lib/program.ts';
import type { Logs, ParsedLog } from '../lib/types.ts';

/** ISO date `n` days after `start`, without reading the clock. */
export function addDays(start: string, n: number): string {
  const d = new Date(`${start}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

/** A day's log: planned with one exercise; `sets` logged of `planned` sets. */
export function day(session: string, sets = 2, planned = 2, exercise = 'Leg Press'): ParsedLog {
  const plan = Array.from({ length: planned }, () => '60 x 8-12').join(', ');
  const actual = sets ? `\n\n## Actual\n- ${exercise}: ${Array.from({ length: sets }, () => '60x10').join(', ')}` : '';
  return parseLog(
    `---\nsession: ${session}\nstatus: ${sets ? 'done' : 'planned'}\n---\n\n## Plan\n- ${exercise}: ${plan}${actual}\n`,
  );
}

/** The next `n` sessions, each one finished on its own day, starting from `logs`. */
export function runSessions(programMd: string, n: number, logs: Logs = {}, start = '2026-12-01'): string[] {
  const program = parseProgram(programMd);
  const out: string[] = [];
  const all: Logs = { ...logs };
  for (let i = 0; i < n; i++) {
    const s = nextUp(program, all);
    if (!s) break;
    out.push(s.name);
    all[addDays(start, i)] = day(s.name);
  }
  return out;
}

/** Same, but through planNext, the way the Today screen does it: plan on `today`, log every set, move to the next day. */
export function runToday(programMd: string, n: number, start = '2026-12-01'): string[] {
  const out: string[] = [];
  const logs: Logs = {};
  for (let i = 0; i < n; i++) {
    const today = addDays(start, i);
    const next = planNext(logs, programMd, today);
    if (!next) break;
    const planned = parseLog(next.text);
    out.push(planned.session);
    // Logging a set marks the day done (lib/log-set.ts).
    logs[today] = parseLog(
      `${next.text.replace('status: planned', 'status: done')}\n## Actual\n${planned.plan.map(p => `- ${p.exercise}: ${p.sets.map(() => '10x10').join(', ')}`).join('\n')}\n`,
    );
  }
  return out;
}

/** No session comes round twice in a row. */
export const noBackToBack = (seq: string[]): boolean => seq.every((s, i) => i === 0 || s !== seq[i - 1]);

/** A program.md with sessions of one slot each and the given rotation. */
export function program(rotation: string[], sessions: string[] = [...new Set(rotation)], status = 'active'): string {
  const body = sessions
    .map(
      n =>
        `### ${n}\n\n| Exercise | Sets x Reps | Target RPE | Notes |\n|---|---|---|---|\n| Leg Press | 2 x 8–12 | | |\n`,
    )
    .join('\n');
  return `# Program: T\n\n## Meta\n- rotation: ${rotation.join(' → ')}\n- status: ${status}\n\n## Sessions\n\n${body}`;
}
