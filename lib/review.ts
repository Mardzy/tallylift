// Turn a parsed review and the logs into the data one review page shows.
// Pure functions, like session.ts. The numbers come from the logs; the words
// (analysis, proposals, decisions) come from the review file.
import { SPLIT_ORDER, finishedSets, fmt, rangeDate, shortDate } from './session.ts';
import type { ExerciseNames, LogSet, Logs, ParsedReview, ReviewData, ReviewLift, Trend } from './types.ts';

const DATE = /^\d{4}-\d{2}-\d{2}$/;

/** Estimated 1RM (Epley); NaN for bodyweight loads. */
const e1rm = ({ load, reps }: LogSet): number => Number(load) * (1 + parseInt(reps, 10) / 30);

/** Up or down when set 1's estimated 1RM moved more than 2%. */
function trend(first: LogSet, latest: LogSet, times: number): Trend {
  if (times < 2) return 'once';
  const change = e1rm(latest) / e1rm(first) - 1;
  if (!Number.isFinite(change) || Math.abs(change) <= 0.02) return 'flat';
  return change > 0 ? 'up' : 'down';
}

/** ISO week of a date, "W47". */
export function isoWeek(date: string): string {
  const d = new Date(`${date}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + 3 - ((d.getUTCDay() + 6) % 7)); // the Thursday of that week decides the year
  const day = (d.getTime() - Date.UTC(d.getUTCFullYear(), 0, 1)) / 864e5;
  return `W${Math.floor(day / 7) + 1}`;
}

function weeks(days: string[], from: string, to: string): ReviewData['weeks'] {
  const out = new Map<string, number>();
  for (const d = new Date(`${from}T12:00:00Z`); d.toISOString().slice(0, 10) <= to; d.setUTCDate(d.getUTCDate() + 1)) {
    out.set(isoWeek(d.toISOString().slice(0, 10)), 0);
  }
  for (const day of days) out.set(isoWeek(day), (out.get(isoWeek(day)) ?? 0) + 1);
  return [...out].map(([week, sessions]) => ({ week, sessions }));
}

/**
 * The review page's data.
 * @param logs     from TrainingStore.readLogs
 * @param names    from TrainingStore.readExerciseNames
 * @param review   from TrainingStore.readReviews
 */
export function buildReview(logs: Logs, names: ExerciseNames, id: string, review: ParsedReview): ReviewData {
  const { from, to } = review;
  if (!DATE.test(from) || !DATE.test(to)) throw new Error(`review ${id} needs "from:" and "to:" dates (YYYY-MM-DD)`);

  const days = Object.keys(logs)
    .filter(d => d >= from && d <= to && finishedSets(logs, d).length)
    .sort();
  const seen = new Map<string, { session: string; sets: { date: string; set: LogSet }[] }>();
  for (const day of days) {
    const log = logs[day];
    for (const { exercise, sets } of finishedSets(logs, day)) {
      const top = sets[0];
      if (!log || !top) continue;
      const entry = seen.get(exercise) ?? { session: log.session, sets: [] };
      if (entry.sets.at(-1)?.date !== day) entry.sets.push({ date: day, set: top });
      entry.session = log.session;
      seen.set(exercise, entry);
    }
  }

  const lifts = [...seen].map(([exercise, { session, sets }]): ReviewLift => {
    const shown = names[exercise];
    const first = sets[0];
    const latest = sets.at(-1);
    if (!first || !latest) throw new Error(`no sets for ${exercise}`);
    return {
      id: exercise,
      name: shown?.name ?? exercise,
      kit: shown?.kit ?? '',
      side: shown?.side ?? '',
      session,
      times: sets.length,
      first: { set: fmt(first.set), date: shortDate(first.date) },
      latest: { set: fmt(latest.set), date: shortDate(latest.date) },
      trend: trend(first.set, latest.set, sets.length),
    };
  });
  const rank = (s: string): number => {
    const i = SPLIT_ORDER.indexOf(s.toLowerCase());
    return i < 0 ? SPLIT_ORDER.length : i;
  };
  lifts.sort((a, b) => rank(a.session) - rank(b.session));

  const year = (d: string): string => d.slice(0, 4);
  return {
    id,
    title: review.mock ? 'Mock review' : 'Review',
    period: `${rangeDate(from)}${year(from) !== year(to) ? ` ${year(from)}` : ''} – ${rangeDate(to)} ${year(to)}`,
    mock: review.mock,
    weeks: weeks(days, from, to),
    lifts,
    analysis: review.analysis,
    proposals: review.proposals,
    report: review.report,
  };
}
