// Which set a voice workout asks for next (#1029): the day Train is on, and the exercise whose turn it is. Pure.
import { activeDates, isComplete } from './active.ts';
import { buildSession } from './session.ts';
import type { ExerciseNames, Logs, SessionRow } from './types.ts';

export interface NextSet {
  row: SessionRow;
  /** 0-based: the set to log. */
  index: number;
  /** The weight that is due (kg, as stored), or '' when nothing says. */
  load: string;
  /** The reps planned, as written ("8", "max"). */
  reps: string;
}

export type VoiceDay =
  { state: 'no-workout' } | { state: 'done'; date: string } | { state: 'open'; date: string; next: NextSet };

const logged = (row: SessionRow) => row.did?.length ?? 0;
const open = (row: SessionRow) => logged(row) < row.goals.length;

/** The first exercise with sets left; in a superset, the one of the group that is furthest behind. */
export function nextSet(all: SessionRow[], doneByHand: readonly string[] = []): NextSet | null {
  // An exercise marked done on Train is finished, whatever its sets say.
  const rows = all.filter(r => !doneByHand.includes(r.id));
  const at = rows.findIndex(open);
  if (at < 0) return null;
  const first = rows[at]!;
  let end = at + 1;
  while (first.superset && rows[end]?.superset === first.superset) end++;
  const row = rows
    .slice(at, end)
    .filter(open)
    .reduce((a, b) => (logged(b) < logged(a) ? b : a));
  const index = logged(row);
  const goal = row.goals[index]!;
  const before = row.did?.[index - 1] ?? row.previous[index];
  return { row, index, load: goal.load || (before?.split(' × ')[0] ?? ''), reps: goal.reps };
}

/** `doneByHand`: the exercises of a day marked done on this device. */
export function voiceDay(
  logs: Logs,
  names: ExerciseNames,
  today: string,
  hour: number,
  doneByHand: (date: string) => readonly string[] = () => [],
): VoiceDay {
  const date = activeDates(logs, today, hour).at(-1);
  if (!date) return { state: 'no-workout' };
  const next = isComplete(logs[date]) ? null : nextSet(buildSession(logs, names, date).rows, doneByHand(date));
  if (next) return { state: 'open', date, next };
  return date === today ? { state: 'done', date } : { state: 'no-workout' };
}
