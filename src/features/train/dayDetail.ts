import type { Activity } from '../../../lib/cardio';
import type { Logs } from '../../../lib/types';
import { dayMarks } from './monthDays';

/** A planned day: its date and the session planned there. */
export interface DayPlan {
  date: string;
  session: string;
}

/** The selected day, as the panel under the calendar shows it. */
export interface DayDetail {
  date: string;
  /** The session logged or planned on the day, or null when it has none. */
  session: string | null;
  state: 'done' | 'planned' | 'notDone' | 'empty';
  exercises: string[];
  activities: Activity[];
  /** Where a tap on the session goes: Train for today, Results for the past; null for a plan ahead. */
  href: string | null;
  /** Where a tap on an activity goes: the day's page, which lists them (Train does not); null when it has none yet. */
  activityHref: string | null;
}

export function dayDetail(logs: Logs, date: string, today: string): DayDetail {
  const log = logs[date];
  const { done, planned, missed } = dayMarks(log, date < today);
  const lines = done ? log!.actual.filter(a => a.sets.length) : planned ? log!.plan : [];
  const state = done ? 'done' : planned ? (missed ? 'notDone' : 'planned') : 'empty';
  let href: string | null = null;
  if (date === today) href = '#/today';
  else if (date < today || done) href = `#/history/${date}`;
  return {
    date,
    session: done ?? planned,
    state,
    // An exercise on two lines (a warm-up block and the work sets) is named once.
    exercises: [...new Set(lines.map(l => l.exercise))],
    activities: log?.activities ?? [],
    href,
    activityHref: date <= today || done ? `#/history/${date}` : null,
  };
}
