// The JSON API the page reads in the dev server, and the contract a real backend
// would implement later:
//
//   GET /__coach/api/sessions         → SessionIndex (planned days and review ids)
//   GET /__coach/api/sessions/:date   → SessionData, or { error } with 404
//   GET /__coach/api/reviews/:id      → ReviewData, or { error } with 404
//
// Framework-free so it can be tested directly and moved into any server.
import { isAbandoned } from './active.ts';
import { nowHour, todayIso } from './dates.ts';
import { buildReview } from './review.ts';
import { buildSession, plannedDates, unplannedDates } from './session.ts';
import type { TrainingStore } from './store/types.ts';
import type { ExerciseNames, Logs, ReviewData, Reviews, SessionIndex } from './types.ts';

export const API_BASE = '/__coach/api';
/** Dev-server event: the data changed, refetch. */
export const DATA_CHANGED = 'coach:data-changed';

export interface SessionDataOptions {
  store: TrainingStore;
  /** Defaults to the store's default athlete. */
  athlete?: string | undefined;
  /** Build only this day (YYYY-MM-DD): used for the single-file page. */
  date?: string | undefined;
  /** Build only this review (e.g. "2026-W50"): used for the single-file review page. */
  review?: string | undefined;
}

const message = (e: unknown): string => (e instanceof Error ? e.message : String(e));

/** One athlete's logs, the exercise names and the reviews, from the store. */
export async function readData({ store, athlete }: SessionDataOptions): Promise<[Logs, ExerciseNames, Reviews]> {
  const who = athlete || (await store.defaultAthlete());
  return Promise.all([store.readLogs(who), store.readExerciseNames(), store.readReviews(who)]);
}

/** One review's page data; throws when there is no such review. */
export function reviewPage(logs: Logs, names: ExerciseNames, reviews: Reviews, id: string): ReviewData {
  const review = Object.hasOwn(reviews, id) ? reviews[id] : undefined;
  if (!review) throw new Error(`no review "${id}"; reviews live in athletes/<id>/reviews/<id>.md`);
  return buildReview(logs, names, id, review);
}

/** Which planned days build, and why the others don't; and which reviews exist. */
export function sessionIndex(
  logs: Logs,
  names: ExerciseNames,
  reviews: Reviews,
  today: string,
  hour?: number,
): SessionIndex {
  const index: SessionIndex = { dates: [], initialDate: null, errors: {}, reviews: Object.keys(reviews).sort() };
  for (const d of plannedDates(logs, today)) {
    try {
      buildSession(logs, names, d);
      index.dates.push(d);
    } catch (e) {
      index.errors[d] = message(e);
    }
  }
  // Days with sets and no plan can be opened from Results, but are never the day Train opens on (#821).
  const plannedDays = [...index.dates];
  for (const d of unplannedDates(logs, today)) {
    try {
      buildSession(logs, names, d);
      index.dates.push(d);
    } catch (e) {
      index.errors[d] = message(e);
    }
  }
  index.dates.sort();
  // Open on the newest day that builds.
  // An abandoned half-finished day (#762) stays listed but is not the day Train opens on.
  index.initialDate = plannedDays.filter(d => !isAbandoned(logs, d, today, hour)).at(-1) ?? null;
  return index;
}

/** Answer one API request; `path` is relative to API_BASE (may include a query string). */
export async function handleApiRequest(
  options: SessionDataOptions,
  path: string,
): Promise<{ status: number; body: unknown }> {
  const route = path.split('?')[0]?.replace(/\/+$/, '') ?? '';
  const date = route.match(/^\/sessions\/(\d{4}-\d{2}-\d{2})$/)?.[1];
  const review = route.match(/^\/reviews\/([\w.-]+)$/)?.[1];
  if (route !== '/sessions' && !date && !review) return { status: 404, body: { error: `no such endpoint: ${route}` } };
  try {
    const [logs, names, reviews] = await readData(options);
    if (!date && !review) return { status: 200, body: sessionIndex(logs, names, reviews, todayIso(), nowHour()) };
    try {
      const body = date ? buildSession(logs, names, date) : reviewPage(logs, names, reviews, review ?? '');
      return { status: 200, body };
    } catch (e) {
      return { status: 404, body: { error: message(e) } };
    }
  } catch (e) {
    return { status: 500, body: { error: message(e) } };
  }
}
