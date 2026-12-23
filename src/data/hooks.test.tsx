// The data hooks on TanStack Query, against the sample data in an in-memory store (no mocks): what they return, and what
// refetches after a write, a completed sync, a focus or a legacy bump.
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, cleanup, renderHook, waitFor } from '@testing-library/react';
import type * as React from 'react';
import { afterEach, describe, expect, it } from 'vitest';
import exercises from '../../exercises.json';
import { createFsStore } from '../../lib/store/fs-store';
import { memoryFs } from '../../lib/store/memory-fs';
import type { ExerciseNames } from '../../lib/types';
import {
  dataKeys,
  DataProvider,
  invalidateAll,
  invalidateForPath,
  keysReading,
  useReview,
  useSession,
  useSessionIndex,
} from './hooks';
import { sampleFiles } from './sample';
import { storeSource, type SessionSource } from './source';

afterEach(cleanup);

const LOG_DIR = 'athletes/sam/log';

function setup() {
  const fs = memoryFs({ ...sampleFiles });
  const store = createFsStore(fs, exercises as ExerciseNames);
  const real = storeSource(store);
  const calls = { index: 0, session: 0, review: 0 };
  const source: SessionSource = {
    index: () => (calls.index++, real.index()),
    session: date => (calls.session++, real.session(date)),
    review: id => (calls.review++, real.review(id)),
  };
  const client = new QueryClient({ defaultOptions: { queries: { retry: false, staleTime: Infinity } } });
  let revision = 0;
  const wrapper = ({ children }: { children: React.ReactNode }) => (
    <QueryClientProvider client={client}>
      <DataProvider source={source} revision={revision}>
        {children}
      </DataProvider>
    </QueryClientProvider>
  );
  return { fs, client, calls, wrapper, bump: () => revision++ };
}

describe('keysReading', () => {
  it('a day log and the exercise files feed every page', () => {
    expect(keysReading(`${LOG_DIR}/2026-12-11.md`)).toEqual([dataKeys.all]);
    expect(keysReading('exercises.md')).toEqual([dataKeys.all]);
    expect(keysReading('exercises.app.json')).toEqual([dataKeys.all]);
  });

  it('a review file feeds the list of reviews and that review only', () => {
    expect(keysReading('athletes/sam/reviews/2026-W50.md')).toEqual([dataKeys.index(), dataKeys.review('2026-W50')]);
  });

  it('the program and the splits beside it feed Train, and the profile feeds its profile card', () => {
    for (const path of ['athletes/sam/program.md', 'athletes/sam/splits/a.md'])
      expect(keysReading(path), path).toEqual([dataKeys.splitInfo(), dataKeys.proposal()]);
    expect(keysReading('athletes/sam/profile.md')).toEqual([dataKeys.profileCard()]);
  });

  it('the athlete marker feeds none of them', () => {
    expect(keysReading('.coach.json')).toEqual([]);
  });
});

describe('the data hooks', () => {
  it('load the index, a session and a review', async () => {
    const { wrapper } = setup();
    const index = renderHook(() => useSessionIndex(), { wrapper });
    expect(index.result.current.isPending).toBe(true);
    await waitFor(() => expect(index.result.current.isSuccess).toBe(true));
    expect(index.result.current.data?.dates).toContain('2026-12-11');
    const session = renderHook(() => useSession('2026-12-11'), { wrapper });
    await waitFor(() => expect(session.result.current.isSuccess).toBe(true));
    const review = renderHook(() => useReview('2026-W50'), { wrapper });
    await waitFor(() => expect(review.result.current.isSuccess).toBe(true));
  });

  it('wait while there is no date or id, and fetch nothing', () => {
    const { wrapper, calls } = setup();
    const session = renderHook(() => useSession(null), { wrapper });
    const review = renderHook(() => useReview(null), { wrapper });
    expect(session.result.current).toMatchObject({ isPending: true, isFetching: false, isLoading: false });
    expect(review.result.current).toMatchObject({ isPending: true, isFetching: false });
    expect(calls).toEqual({ index: 0, session: 0, review: 0 });
  });

  it('report an error for a review that does not exist', async () => {
    const { wrapper } = setup();
    const { result } = renderHook(() => useReview('nope'), { wrapper });
    await waitFor(() => expect(result.current.isError).toBe(true));
    expect(result.current.error?.message).toMatch(/no review/);
  });

  it('refetch from the source when asked', async () => {
    const { wrapper, calls } = setup();
    const { result } = renderHook(() => useSessionIndex(), { wrapper });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    act(() => result.current.refetch());
    await waitFor(() => expect(calls.index).toBe(2));
  });
});

describe('what a write refetches', () => {
  it('a new day log shows up in the index, and the session pages read again', async () => {
    const { wrapper, calls, fs, client } = setup();
    const index = renderHook(() => useSessionIndex(), { wrapper });
    const session = renderHook(() => useSession('2026-12-11'), { wrapper });
    await waitFor(() => expect(index.result.current.isSuccess && session.result.current.isSuccess).toBe(true));
    expect(index.result.current.data?.dates).not.toContain('2026-12-18');
    const before = { ...calls };

    const planned = sampleFiles[`${LOG_DIR}/2026-12-11.md`]!.replaceAll('2026-12-11', '2026-12-18');
    await fs.writeText(`${LOG_DIR}/2026-12-18.md`, planned);
    await act(() => invalidateForPath(client, `${LOG_DIR}/2026-12-18.md`));

    await waitFor(() => expect(index.result.current.data?.dates).toContain('2026-12-18'));
    expect(calls.index).toBe(before.index + 1);
    expect(calls.session).toBe(before.session + 1);
  });

  it('a program write refetches nothing', async () => {
    const { wrapper, calls, client } = setup();
    const index = renderHook(() => useSessionIndex(), { wrapper });
    await waitFor(() => expect(index.result.current.isSuccess).toBe(true));
    await act(() => invalidateForPath(client, 'athletes/sam/program.md'));
    expect(calls.index).toBe(1);
    expect(client.getQueryState(dataKeys.index())?.isInvalidated).toBe(false);
  });

  it('a review write marks the index and that review, not the sessions or other reviews', async () => {
    const { client } = setup();
    for (const key of [
      dataKeys.index(),
      dataKeys.session('2026-12-11'),
      dataKeys.review('2026-W50'),
      dataKeys.review('2026-W49'),
    ])
      client.setQueryData(key, {});
    await invalidateForPath(client, 'athletes/sam/reviews/2026-W50.md');
    const invalidated = (key: readonly unknown[]) => client.getQueryState(key)?.isInvalidated;
    expect(invalidated(dataKeys.index())).toBe(true);
    expect(invalidated(dataKeys.review('2026-W50'))).toBe(true);
    expect(invalidated(dataKeys.session('2026-12-11'))).toBe(false);
    expect(invalidated(dataKeys.review('2026-W49'))).toBe(false);
  });

  it('a completed sync or a window focus refetches everything on screen', async () => {
    const { wrapper, calls, client } = setup();
    const index = renderHook(() => useSessionIndex(), { wrapper });
    const session = renderHook(() => useSession('2026-12-11'), { wrapper });
    await waitFor(() => expect(index.result.current.isSuccess && session.result.current.isSuccess).toBe(true));
    await act(() => invalidateAll(client));
    await waitFor(() => expect(calls).toMatchObject({ index: 2, session: 2 }));
  });

  it('a revision bump (legacy screens after a write) refetches everything, but the first render does not', async () => {
    const { wrapper, calls, bump } = setup();
    const { result, rerender } = renderHook(() => useSessionIndex(), { wrapper });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(calls.index).toBe(1);
    bump();
    rerender();
    await waitFor(() => expect(calls.index).toBe(2));
  });
});
