// Where the page gets its data from. Components never call this directly: they use the hooks in ./hooks.tsx.
import { nowHour, todayIso } from '../../lib/dates';
import { readData, reviewPage, sessionIndex } from '../../lib/api';
import { buildSession } from '../../lib/session';
import type { TrainingStore } from '../../lib/store/types';
import type { ReviewData, SessionData, SessionIndex } from '../../lib/types';

export interface SessionSource {
  index(): Promise<SessionIndex>;
  session(date: string): Promise<SessionData>;
  review(id: string): Promise<ReviewData>;
}

/** Build pages straight from a store, in the app (no server). */
export function storeSource(store: TrainingStore): SessionSource {
  const options = { store };
  return {
    index: async () => {
      const [logs, names, reviews] = await readData(options);
      return sessionIndex(logs, names, reviews, todayIso(), nowHour());
    },
    session: async date => {
      const [logs, names] = await readData(options);
      return buildSession(logs, names, date);
    },
    review: async id => {
      const [logs, names, reviews] = await readData(options);
      return reviewPage(logs, names, reviews, id);
    },
  };
}
