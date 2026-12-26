import type { Activity } from '../../../lib/cardio';
import type { Logs } from '../../../lib/types';
import { dayMarks } from './monthDays';

/** The selected day, as the panel under the calendar shows it. */
export interface DayDetail {
  date: string;
  /** The session logged or planned on the day, or null when it has none. */
  session: string | null;
  state: 'done' | 'planned' | 'notDone' | 'empty';
  exercises: string[];
  activities: Activity[];
  /** Where a tap on the day's rows goes: Train for today, Results for the past; null for a plan ahead. */
  href: string | null;
}

export function dayDetail(logs: Logs, date: string, today: string): DayDetail {
  const log = logs[date];
  const { done, planned } = dayMarks(log);
  const lines = done ? log!.actual.filter(a => a.sets.length) : planned ? log!.plan : [];
  const state = done ? 'done' : planned ? (date < today ? 'notDone' : 'planned') : 'empty';
  let href: string | null = null;
  if (date === today) href = '#/today';
  else if (date < today || done) href = `#/history/${date}`;
  return {
    date,
    session: done ?? planned,
    state,
    exercises: lines.map(l => l.exercise),
    activities: log?.activities ?? [],
    href,
  };
}
