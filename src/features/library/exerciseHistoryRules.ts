// What an exercise's detail page shows about its logged days: pure functions, no React.
import { rowNotes } from '../../../lib/notes';
import type { ExerciseDisplay, LogSet, Logs, RowNotes } from '../../../lib/types';
import { showLoad, type Units } from '../../../lib/units';

/** The weight of a load: "85" is 85, "BW+10" is 10 and "BW" is 0. */
export const loadOf = (load: string): number => parseFloat(load.replace(/^BW\s*\+?/i, '')) || 0;
const repsOf = (reps: string): number => Number(reps.replace('+', '')) || 0;

/** Whether set `b` beats set `a`: heavier, or the same weight for more reps. */
export const beats = (a: LogSet, b: LogSet): boolean =>
  loadOf(b.load) > loadOf(a.load) || (loadOf(b.load) === loadOf(a.load) && repsOf(b.reps) > repsOf(a.reps));

export interface LoggedDay {
  date: string;
  sets: LogSet[];
  /** The heaviest set, then the one with most reps. */
  top: LogSet;
  /** Absent when nothing was noted that day. */
  notes?: RowNotes;
}

/** One exercise's logged days, oldest first. */
export function daysOf(logs: Logs, id: string): LoggedDay[] {
  return Object.keys(logs)
    .sort()
    .flatMap(date => {
      const sets = (logs[date]?.actual ?? []).filter(line => line.exercise === id).flatMap(line => line.sets);
      const [first, ...rest] = sets;
      if (!first) return [];
      const notes = rowNotes(logs[date]?.actual ?? [], id);
      return [{ date, sets, top: rest.reduce((a, b) => (beats(a, b) ? b : a), first), ...(notes && { notes }) }];
    });
}

/** The day with the best top set, or null when never logged. */
export function bestDay(days: LoggedDay[]): LoggedDay | null {
  const [first, ...rest] = days;
  return first ? rest.reduce((a, b) => (beats(a.top, b.top) ? b : a), first) : null;
}

/** How many days the exercise is planned or logged on. */
export function daysUsed(logs: Logs, id: string): number {
  return Object.values(logs).filter(
    log => log.plan.some(p => p.exercise === id) || log.actual.some(a => a.exercise === id),
  ).length;
}

/** Why Delete is off, or `free` when the exercise can be deleted. Codes, not sentences. */
export type DeleteRule = 'builtin' | 'used' | 'split' | 'free';
export const deleteRuleOf = (e: ExerciseDisplay, used: number, inSplit: boolean): DeleteRule =>
  !e.custom ? 'builtin' : used > 0 ? 'used' : inSplit ? 'split' : 'free';

export const RECENT_DAYS = 5;

export interface HistoryView {
  best: { set: string; date: string } | null;
  /** The newest days first, at most `RECENT_DAYS`. */
  recent: { date: string; sets: string; top: string; notes?: RowNotes }[];
}

const setText = (set: LogSet, units: Units): string => `${showLoad(set.load, units)} × ${set.reps}`;

/** The best set and the recent days, with loads in the person's units. */
export function historyView(days: LoggedDay[], units: Units): HistoryView {
  const best = bestDay(days);
  return {
    best: best ? { set: setText(best.top, units), date: best.date } : null,
    recent: [...days]
      .reverse()
      .slice(0, RECENT_DAYS)
      .map(d => ({
        date: d.date,
        sets: d.sets.map(s => setText(s, units)).join(', '),
        top: showLoad(d.top.load, units),
        ...(d.notes && { notes: d.notes }),
      })),
  };
}

export interface ChartPoint {
  date: string;
  x: number;
  y: number;
}

/** Where each day's top weight sits in a `width` x `height` box with `pad` around it; heavier is higher. */
export function chartPoints(days: LoggedDay[], box: { width: number; height: number; pad: number }): ChartPoint[] {
  const weights = days.map(d => loadOf(d.top.load));
  const lo = Math.min(...weights);
  const hi = Math.max(...weights);
  const { width, height, pad } = box;
  return days.map((d, i) => ({
    date: d.date,
    x: days.length < 2 ? width / 2 : pad + (i * (width - 2 * pad)) / (days.length - 1),
    y: hi === lo ? height / 2 : height - pad - (((weights[i] ?? lo) - lo) * (height - 2 * pad)) / (hi - lo),
  }));
}
