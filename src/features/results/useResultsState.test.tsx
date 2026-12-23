import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, cleanup, renderHook, waitFor } from '@testing-library/react';
import type * as React from 'react';
import { afterEach, describe, expect, it } from 'vitest';
import exercises from '../../../exercises.json';
import { createFsStore } from '../../../lib/store/fs-store';
import { memoryFs } from '../../../lib/store/memory-fs';
import type { ExerciseNames } from '../../../lib/types';
import { sampleFiles } from '../../data/sample';
import { setSettings } from '../../shared/settings';
import { useResultsState } from './useResultsState';

afterEach(() => {
  cleanup();
  setSettings({ leftHanded: false });
});

async function setup(files: Record<string, string> = sampleFiles, day: string | null = null) {
  const store = createFsStore(memoryFs({ ...files }), exercises as ExerciseNames);
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const wrapper = ({ children }: { children: React.ReactNode }) => (
    <QueryClientProvider client={client}>{children}</QueryClientProvider>
  );
  const renderDay = (d: string) => `day ${d}`;
  const hook = renderHook(() => useResultsState({ store, day, back: '#/history', renderDay }), { wrapper });
  expect(hook.result.current.loading).toBe(true);
  await waitFor(() => expect(hook.result.current.loading).toBe(false));
  return hook.result;
}

describe('useResultsState', () => {
  it('groups the logged days by month, newest first, with the reviews beside them', async () => {
    const r = await setup({ ...sampleFiles });
    expect(r.current.error).toBeNull();
    expect(r.current.empty).toBe(false);
    expect(r.current.months.map(m => m.label)).toEqual(['Dec. 2026']);
    expect(r.current.months[0]?.days.map(d => d.day)).toEqual(['2026-12-11', '2026-12-08', '2026-12-04']);
    expect(r.current.reviewIds).toEqual(['2026-W50']);
  });

  it('marks a planned day with no sets as having 0 sets', async () => {
    const r = await setup();
    expect(r.current.months[0]?.days[0]?.sets).toBe(0);
    expect(r.current.months[0]?.days[1]?.sets).toBeGreaterThan(0);
  });

  it('is empty on an empty data folder', async () => {
    const r = await setup({ '.coach.json': sampleFiles['.coach.json']! });
    expect(r.current.empty).toBe(true);
  });

  it('passes the picked day, Back and the day slot through', async () => {
    const r = await setup(sampleFiles, '2026-12-08');
    expect(r.current.day).toBe('2026-12-08');
    expect(r.current.back).toBe('#/history');
    expect(r.current.renderDay('2026-12-08')).toBe('day 2026-12-08');
  });

  it('follows the left-handed setting', async () => {
    setSettings({ leftHanded: true });
    const r = await setup();
    expect(r.current.mirrored).toBe(true);
  });
});

describe('useResultsState windowing', () => {
  const day = (m: number) => `2026-${String(m).padStart(2, '0')}-10`;
  const manyMonths = () => {
    const files: Record<string, string> = { '.coach.json': sampleFiles['.coach.json']! };
    const base = Object.entries(sampleFiles).find(([k]) => /\/log\/.*\.md$/.test(k));
    return { files, base };
  };

  it('draws the newest months first and adds more on request', async () => {
    const { files, base } = manyMonths();
    expect(base).toBeDefined();
    for (let m = 1; m <= 8; m++) files[base![0].replace(/\d{4}-\d{2}-\d{2}/, day(m))] = base![1];
    const r = await setup(files);
    expect(r.current.months).toHaveLength(3);
    expect(r.current.hasEarlier).toBe(true);
    act(() => r.current.showEarlier());
    expect(r.current.months).toHaveLength(6);
    act(() => r.current.showEarlier());
    expect(r.current.months).toHaveLength(8);
    expect(r.current.hasEarlier).toBe(false);
  });

  it('draws an older picked day without a click', async () => {
    const { files, base } = manyMonths();
    for (let m = 1; m <= 8; m++) files[base![0].replace(/\d{4}-\d{2}-\d{2}/, day(m))] = base![1];
    const r = await setup(files, day(2));
    expect(r.current.months.map(g => g.key)).toContain('2026-02');
    expect(r.current.months).toHaveLength(7);
  });
});

describe('useResultsState showing more after a deep link', () => {
  it('adds a page to what is drawn, not to what was asked for', async () => {
    const base = Object.entries(sampleFiles).find(([k]) => /\/log\/.*\.md$/.test(k))!;
    const files: Record<string, string> = { '.coach.json': sampleFiles['.coach.json']! };
    for (let m = 1; m <= 12; m++)
      files[base[0].replace(/\d{4}-\d{2}-\d{2}/, `2026-${String(m).padStart(2, '0')}-10`)] = base[1];
    const r = await setup(files, '2026-07-10');
    expect(r.current.months).toHaveLength(6);
    act(() => r.current.showEarlier());
    expect(r.current.months).toHaveLength(9);
  });
});

describe('useResultsState showing more reviews after a deep link', () => {
  it('adds a page to the reviews that are drawn', async () => {
    const base = Object.entries(sampleFiles).find(([k]) => /\/reviews\/.*\.md$/.test(k))!;
    const files: Record<string, string> = { ...sampleFiles };
    for (let w = 37; w <= 50; w++) files[base[0].replace(/W\d+/, `W${w}`)] = base[1];
    const store = createFsStore(memoryFs(files), exercises as ExerciseNames);
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    const wrapper = ({ children }: { children: React.ReactNode }) => (
      <QueryClientProvider client={client}>{children}</QueryClientProvider>
    );
    const hook = renderHook(
      () => useResultsState({ store, day: null, back: '#/history', renderDay: String, review: '2026-W42' }),
      { wrapper },
    );
    await waitFor(() => expect(hook.result.current.loading).toBe(false));
    expect(hook.result.current.reviewIds).toHaveLength(9);
    act(() => hook.result.current.showEarlierReviews());
    expect(hook.result.current.reviewIds).toHaveLength(13);
  });
});
