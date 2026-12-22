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
import { TAG_SEPARATOR, useLibraryState } from './useLibraryState';

afterEach(() => {
  cleanup();
  setSettings({ leftHanded: false });
});

async function setup() {
  const store = createFsStore(memoryFs({ ...sampleFiles }), exercises as ExerciseNames);
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const wrapper = ({ children }: { children: React.ReactNode }) => (
    <QueryClientProvider client={client}>{children}</QueryClientProvider>
  );
  const hook = renderHook(() => useLibraryState({ store, back: '#/more' }), { wrapper });
  expect(hook.result.current.loading).toBe(true);
  await waitFor(() => expect(hook.result.current.loading).toBe(false));
  return hook.result;
}

describe('useLibraryState', () => {
  it('lists every exercise, then narrows by search', async () => {
    const r = await setup();
    const all = r.current.total;
    expect(all).toBeGreaterThan(10);
    expect(r.current.shown).toHaveLength(all);
    expect(r.current.back).toBe('#/more');
    act(() => r.current.onQueryChange(null, { value: 'pulldown' }));
    expect(r.current.shown.length).toBeGreaterThan(0);
    expect(r.current.shown.length).toBeLessThan(all);
  });

  it('adds a tag for a picked filter and removes it when dismissed', async () => {
    const r = await setup();
    const all = r.current.total;
    act(() => r.current.toggle('equipment', 'machine'));
    expect(r.current.active).toEqual([{ facet: 'equipment', value: 'machine' }]);
    expect(r.current.filterCount).toBe(1);
    expect(r.current.shown.length).toBeLessThan(all);
    act(() => r.current.dismissTag(null, { value: `equipment${TAG_SEPARATOR}machine` }));
    expect(r.current.active).toEqual([]);
    expect(r.current.shown).toHaveLength(all);
  });

  it('clears the search and the filters together', async () => {
    const r = await setup();
    act(() => r.current.onQueryChange(null, { value: 'zzzz' }));
    act(() => r.current.toggle('muscle', 'chest'));
    expect(r.current.shown).toHaveLength(0);
    act(() => r.current.clearAll());
    expect(r.current.query).toBe('');
    expect(r.current.active).toEqual([]);
    expect(r.current.shown).toHaveLength(r.current.total);
  });

  it('opens and closes the sheet and follows left-handed mode', async () => {
    const r = await setup();
    act(() => r.current.openSheet());
    expect(r.current.sheetOpen).toBe(true);
    act(() => r.current.closeSheet());
    expect(r.current.sheetOpen).toBe(false);
    expect(r.current.mirrored).toBe(false);
    act(() => setSettings({ leftHanded: true }));
    expect(r.current.mirrored).toBe(true);
  });

  it('counts days logged per exercise', async () => {
    const r = await setup();
    expect(Object.keys(r.current.loggedDays).length).toBeGreaterThan(0);
  });
});
