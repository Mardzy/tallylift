import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { cleanup, renderHook, waitFor } from '@testing-library/react';
import type * as React from 'react';
import { afterEach, describe, expect, it } from 'vitest';
import exercises from '../../../exercises.json';
import { createFsStore } from '../../../lib/store/fs-store';
import { memoryFs } from '../../../lib/store/memory-fs';
import type { ExerciseNames } from '../../../lib/types';
import { sampleFiles } from '../../data/sample';
import { setSettings } from '../../shared/settings';
import { useReviewState } from './useReviewState';

afterEach(() => {
  cleanup();
  setSettings({ leftHanded: false });
});

async function setup(id: string, files: Record<string, string> = sampleFiles) {
  const store = createFsStore(memoryFs({ ...files }), exercises as ExerciseNames);
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const wrapper = ({ children }: { children: React.ReactNode }) => (
    <QueryClientProvider client={client}>{children}</QueryClientProvider>
  );
  const hook = renderHook(() => useReviewState({ store, id }), { wrapper });
  expect(hook.result.current.loading).toBe(true);
  await waitFor(() => expect(hook.result.current.loading).toBe(false));
  return hook.result;
}

describe('useReviewState', () => {
  it('reads one review with its lifts and the sessions of the period', async () => {
    const r = await setup('2026-W50');
    expect(r.current.error).toBeNull();
    expect(r.current.missing).toBe(false);
    expect(r.current.review?.lifts.length).toBe(2);
    expect(r.current.sessions).toBe(2);
  });

  it('says missing for an id with no review file, and has no error', async () => {
    const r = await setup('1999-W01');
    expect(r.current.missing).toBe(true);
    expect(r.current.review).toBeNull();
    expect(r.current.error).toBeNull();
  });

  it('follows the left-handed setting', async () => {
    setSettings({ leftHanded: true });
    const r = await setup('2026-W50');
    expect(r.current.mirrored).toBe(true);
  });
});
