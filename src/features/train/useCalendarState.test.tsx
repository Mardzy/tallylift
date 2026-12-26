import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, cleanup, renderHook, waitFor } from '@testing-library/react';
import type * as React from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import exercises from '../../../exercises.json';
import { createFsStore } from '../../../lib/store/fs-store';
import { memoryFs } from '../../../lib/store/memory-fs';
import type { ExerciseNames } from '../../../lib/types';
import { sampleFiles } from '../../data/sample';
import { useCalendarState } from './useCalendarState';

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'], now: new Date('2026-12-11T09:00:00') });
});
afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

const wrapper = ({ children }: { children: React.ReactNode }) => (
  <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
    {children}
  </QueryClientProvider>
);

describe('useCalendarState', () => {
  it('starts on today, follows a picked day, and shows the 1st of another month', async () => {
    const store = createFsStore(memoryFs({ ...sampleFiles }), exercises as ExerciseNames);
    const { result } = renderHook(() => useCalendarState({ store }), { wrapper });
    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(result.current.selected).toBe('2026-12-11');
    act(() => result.current.select('2026-12-08'));
    expect(result.current.detail).toMatchObject({ state: 'done', session: 'Pull A' });
    act(() => result.current.step(1));
    expect(result.current.month).toBe('2027-01');
    expect(result.current.selected).toBe('2027-01-01');
    act(() => result.current.step(-1));
    expect(result.current.selected).toBe('2026-12-08');
  });
});
