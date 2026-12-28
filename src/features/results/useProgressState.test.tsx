import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, cleanup, renderHook, waitFor } from '@testing-library/react';
import type * as React from 'react';
import { afterEach, describe, expect, it } from 'vitest';
import exercises from '../../../exercises.json';
import { createFsStore } from '../../../lib/store/fs-store';
import { memoryFs } from '../../../lib/store/memory-fs';
import type { ExerciseNames } from '../../../lib/types';
import { sampleFiles } from '../../data/sample';
import { useProgressState, WEEKS_PER_PAGE } from './useProgressState';

afterEach(cleanup);

async function setup(files: Record<string, string>) {
  const store = createFsStore(memoryFs({ ...files }), exercises as ExerciseNames);
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const wrapper = ({ children }: { children: React.ReactNode }) => (
    <QueryClientProvider client={client}>{children}</QueryClientProvider>
  );
  const hook = renderHook(() => useProgressState({ store, view: 'volume' }), { wrapper });
  await waitFor(() => expect(hook.result.current.loading).toBe(false));
  return hook.result;
}

const weekly = Object.fromEntries(
  ['10-05', '10-12', '10-19', '10-26', '11-02'].map(d => [
    `athletes/sam/log/2026-${d}.md`,
    `---\ndate: 2026-${d}\nsession: Pull A\n---\n\n## Actual\n- Cable Curl: 20x10\n`,
  ]),
);

describe('useProgressState', () => {
  it('builds records and weekly sets from the logged days', async () => {
    const r = await setup(sampleFiles);
    expect(r.current.empty).toBe(false);
    expect(r.current.records.length).toBeGreaterThan(0);
    expect(r.current.weeks.length).toBeGreaterThan(0);
  });

  it('draws the newest weeks first and more on request', async () => {
    const r = await setup({ '.coach.json': sampleFiles['.coach.json']!, ...weekly });
    expect(r.current.weeks.map(w => w.week)).toHaveLength(WEEKS_PER_PAGE);
    expect(r.current.weeks[0]!.week).toBe('2026-11-02');
    act(() => r.current.showEarlier());
    expect(r.current.weeks).toHaveLength(5);
    expect(r.current.hasEarlier).toBe(false);
  });

  it('is empty before the first set', async () => {
    const r = await setup({ '.coach.json': sampleFiles['.coach.json']! });
    expect(r.current.empty).toBe(true);
  });
});
