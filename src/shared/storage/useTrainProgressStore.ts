// Per-day Train progress kept on the device: the exercise last opened and the exercises marked done by hand.
// One persisted store. Before it (#198, #46) each day had two keys, `tallylift.done.<date>` and `tallylift.ex.<date>`;
// they are read once, then removed, and days older than KEEP_DAYS are dropped as the store loads.
import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { legacyJsonStorage } from './legacyJsonStorage';

export interface DayProgress {
  /** Ids of the exercises marked done by hand. */
  done: string[];
  /** The exercise last opened, or null. */
  open: string | null;
}
export interface TrainProgressState {
  /** Keyed by date, `YYYY-MM-DD`. */
  days: Record<string, DayProgress>;
}

export const TRAIN_PROGRESS_KEY = 'tallylift.trainProgress';
/** Days of progress kept; older days are pruned when the store loads. */
export const KEEP_DAYS = 14;
const DAY = /^\d{4}-\d{2}-\d{2}$/;
const OLD_DONE = 'tallylift.done.';
const OLD_OPEN = 'tallylift.ex.';
/** `YYYY-MM-DD` in local time, the way the saved day keys are written. */
const localDate = (d: Date): string =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

const toIds = (v: unknown): string[] =>
  Array.isArray(v) ? v.filter((id): id is string => typeof id === 'string') : [];

/** Reads whatever was saved, keeping the days that are well formed and no older than KEEP_DAYS before `now`. */
export function toTrainProgress(saved: unknown, now = new Date()): TrainProgressState {
  const raw = (typeof saved === 'object' && saved !== null ? (saved as { days?: unknown }).days : null) ?? {};
  const oldest = localDate(new Date(now.getFullYear(), now.getMonth(), now.getDate() - KEEP_DAYS));
  const days: Record<string, DayProgress> = {};
  if (typeof raw !== 'object') return { days };
  for (const [date, value] of Object.entries(raw)) {
    if (!DAY.test(date) || date < oldest || typeof value !== 'object' || value === null) continue;
    const v = value as Record<string, unknown>;
    days[date] = { done: toIds(v.done), open: typeof v.open === 'string' ? v.open : null };
  }
  return { days };
}

const parse = (raw: string | null): unknown => {
  // eslint-disable-next-line tallylift/state-in-state-hooks -- a bad saved value must not crash Train; this file is the storage plumbing, not a screen
  try {
    return raw === null ? null : (JSON.parse(raw) as unknown);
  } catch {
    return null;
  }
};

/** The per-day keys saved before this store, as one `days` object; undefined when there are none. */
function readOld(): unknown {
  const days: Record<string, { done?: unknown; open?: unknown }> = {};
  for (let i = 0; i < localStorage.length; i++) {
    const key = localStorage.key(i) ?? '';
    const isDone = key.startsWith(OLD_DONE);
    if (!isDone && !key.startsWith(OLD_OPEN)) continue;
    const date = key.slice((isDone ? OLD_DONE : OLD_OPEN).length);
    const value = parse(localStorage.getItem(key));
    days[date] = { ...days[date], [isDone ? 'done' : 'open']: value };
  }
  return Object.keys(days).length > 0 ? { days } : undefined;
}
function removeOld(): void {
  const keys = Array.from({ length: localStorage.length }, (_, i) => localStorage.key(i) ?? '');
  keys.filter(k => k.startsWith(OLD_DONE) || k.startsWith(OLD_OPEN)).forEach(k => localStorage.removeItem(k));
}

export const useTrainProgressStore = create<TrainProgressState>()(
  persist(() => toTrainProgress(null), {
    name: TRAIN_PROGRESS_KEY,
    version: 1,
    storage: legacyJsonStorage<TrainProgressState>({ readOld, afterWrite: removeOld }),
    // Version 0 is the per-day keys saved before this store.
    migrate: saved => toTrainProgress(saved),
    merge: (saved, current) => ({ ...current, ...toTrainProgress(saved) }),
  }),
);

const empty: DayProgress = { done: [], open: null };
const dayOf = (date: string): DayProgress => useTrainProgressStore.getState().days[date] ?? empty;

/** Ids of the exercises marked done by hand on `date`. */
export const readDoneByHand = (date: string): string[] => dayOf(date).done;
/** The exercise last opened on `date`, or null. */
export const readOpenExercise = (date: string): string | null => dayOf(date).open;

function update(date: string, change: Partial<DayProgress>): void {
  useTrainProgressStore.setState(s => ({ days: { ...s.days, [date]: { ...dayOf(date), ...change } } }));
}
export const writeDoneByHand = (date: string, done: string[]): void => update(date, { done });
export const writeOpenExercise = (date: string, open: string): void => update(date, { open });

// Another tab wrote the saved progress: take it in, so two tabs do not overwrite each other's ticks.
window.addEventListener('storage', event => {
  if (event.key === TRAIN_PROGRESS_KEY) void useTrainProgressStore.persist.rehydrate();
});
