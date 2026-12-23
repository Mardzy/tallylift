// Data for components: wrap the app in <DataProvider>, then call useSessionIndex(), useSession(date) or useReview(id).
// Components never see where the data comes from.
//
// Built on TanStack Query (the app mounts a QueryClientProvider in src/app/). The hooks keep the names and the result
// shape they had, so screens written against them don't change. What refetches, and when:
//   - a write to a file invalidates the queries that read that file (`invalidateForPath`, called from the store);
//   - a completed GitHub sync, and the window regaining focus, invalidate everything (`invalidateAll`);
//   - bumping `revision` (what legacy screens do after a write) invalidates everything too.
import { useQuery, useQueryClient, type QueryClient, type QueryKey } from '@tanstack/react-query';
import { createContext, useContext, useEffect, useMemo, useRef, type ReactNode } from 'react';
import type { ReviewData, SessionData, SessionIndex } from '../../lib/types';
import type { SessionSource } from './source';

/** Every query key of this file starts with `data`. */
export const dataKeys = {
  all: ['data'] as const,
  index: () => ['data', 'index'] as const,
  session: (date: string) => ['data', 'session', date] as const,
  review: (id: string) => ['data', 'review', id] as const,
  /** Train's reads of the active split: its program with the logs, the next session it proposes, and the profile card. */
  splitInfo: () => ['data', 'split-info'] as const,
  proposal: () => ['data', 'proposal'] as const,
  profileCard: () => ['data', 'profile-card'] as const,
};

const LOG = /^athletes\/[^/]+\/log\/[^/]+\.md$/;
const REVIEW = /^athletes\/[^/]+\/reviews\/([^/]+)\.md$/;
const PROGRAM = /^athletes\/[^/]+\/(?:program\.md|splits\/[^/]+\.md)$/;
const PROFILE = /^athletes\/[^/]+\/profile\.md$/;
const EXERCISES = new Set(['exercises.md', 'exercises.app.json']);

/**
 * The queries that read a file, as key prefixes. A day's log feeds every page (history and previous results come from
 * all logs), and so do the exercise names; a review file feeds only that review and the list of reviews. The program (and the splits kept
 * beside it) feeds Train's split info and next-session proposal, and the profile feeds Train's profile card. Everything
 * else in the folder (the athlete marker) is read by no query here, so a write there refetches nothing.
 */
export function keysReading(path: string): QueryKey[] {
  if (LOG.test(path) || EXERCISES.has(path)) return [dataKeys.all];
  if (PROGRAM.test(path)) return [dataKeys.splitInfo(), dataKeys.proposal()];
  if (PROFILE.test(path)) return [dataKeys.profileCard()];
  const review = REVIEW.exec(path)?.[1];
  return review === undefined ? [] : [dataKeys.index(), dataKeys.review(review)];
}

/** After a write to `path`: refetch what reads it, and nothing else. */
export async function invalidateForPath(client: QueryClient, path: string): Promise<void> {
  await Promise.all(keysReading(path).map(queryKey => client.invalidateQueries({ queryKey })));
}

/** After a completed sync, a focus, or a legacy bump: refetch everything on screen. */
export async function invalidateAll(client: QueryClient): Promise<void> {
  await client.invalidateQueries();
}

const DataContext = createContext<SessionSource | null>(null);

/**
 * Gives the hooks a source. Bump `revision` (after writing a log) and every query fetches again; a new `source`
 * (another data folder) is the caller's cue to clear the cache.
 */
export function DataProvider({
  source,
  revision,
  children,
}: {
  source: SessionSource;
  revision: number;
  children: ReactNode;
}) {
  const client = useQueryClient();
  const seen = useRef(revision);
  useEffect(() => {
    if (seen.current === revision) return;
    seen.current = revision;
    void invalidateAll(client);
  }, [client, revision]);
  const value = useMemo(() => source, [source]);
  return <DataContext.Provider value={value}>{children}</DataContext.Provider>;
}

export interface QueryResult<T> {
  data: T | undefined;
  error: Error | null;
  status: 'pending' | 'error' | 'success';
  isPending: boolean;
  isError: boolean;
  isSuccess: boolean;
  /** No data yet and a fetch is running. */
  isLoading: boolean;
  /** A fetch is running (first load or refetch). */
  isFetching: boolean;
  refetch: () => void;
}

/** Fetch under `key` and keep the latest result; `key: null` waits. */
function useData<T>(key: QueryKey | null, fetch: (s: SessionSource) => Promise<T>): QueryResult<T> {
  const source = useContext(DataContext);
  if (!source) throw new Error('wrap the app in <DataProvider>');
  const q = useQuery({ queryKey: key ?? ['data', 'idle'], queryFn: () => fetch(source), enabled: key !== null });
  return {
    data: q.data,
    error: q.error,
    status: q.status,
    isPending: q.isPending,
    isError: q.isError,
    isSuccess: q.isSuccess,
    isLoading: q.isLoading,
    isFetching: q.isFetching,
    refetch: () => void q.refetch(),
  };
}

/** Which days exist and which one to show first. */
export const useSessionIndex = (): QueryResult<SessionIndex> => useData(dataKeys.index(), s => s.index());

/** One day's session page data. Waits until a date is known. */
export const useSession = (date: string | null): QueryResult<SessionData> =>
  useData(date ? dataKeys.session(date) : null, s => s.session(date ?? ''));

/** One review's page data. Waits until an id is known. */
export const useReview = (id: string | null): QueryResult<ReviewData> =>
  useData(id ? dataKeys.review(id) : null, s => s.review(id ?? ''));
