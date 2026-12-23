import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, cleanup, renderHook, waitFor } from '@testing-library/react';
import type * as React from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { activitiesOf } from '../../../lib/cardio';
import { todayIso } from '../../../lib/dates';
import { createFsStore } from '../../../lib/store/fs-store';
import { memoryFs } from '../../../lib/store/memory-fs';
import { setSettings } from '../../shared/settings';
import { useAddActivityState } from './useAddActivityState';

const toast = vi.hoisted(() => ({ showToast: vi.fn() }));
vi.mock('../../toast', () => toast);

beforeEach(() => {
  setSettings({ units: 'metric', leftHanded: false });
  toast.showToast.mockClear();
  location.hash = '';
});
afterEach(cleanup);

function setup(back: string | null = null) {
  const fs = memoryFs({ '.coach.json': JSON.stringify({ default_athlete: 'paul' }) });
  const client = new QueryClient();
  const wrapper = ({ children }: { children: React.ReactNode }) => (
    <QueryClientProvider client={client}>{children}</QueryClientProvider>
  );
  const store = createFsStore(fs, {});
  const hook = renderHook(() => useAddActivityState({ store, back }), { wrapper });
  return { fs, store, ...hook };
}
const type = (result: { current: ReturnType<typeof useAddActivityState> }, name: string, minutes: string) => {
  act(() => result.current.onName(null, { value: name }));
  act(() => result.current.onMinutes(null, { value: minutes }));
};

describe('useAddActivityState', () => {
  it('goes back to Train unless told otherwise', () => {
    expect(setup().result.current.back).toBe('#/today');
    expect(setup('#/history').result.current.back).toBe('#/history');
  });

  it('lists what is wrong, writes nothing, and clears a problem once its field is edited', () => {
    const { fs, result } = setup();
    act(() => result.current.onSave());
    expect(result.current.problems).toEqual(['name', 'minutes']);
    act(() => result.current.onName(null, { value: 'Spin' }));
    expect(result.current.problems).toEqual(['minutes']);
    expect(Object.keys(fs.files).some(f => f.includes('/log/'))).toBe(false);
  });

  it("saves today's activity, says so, and returns to Train", async () => {
    const { fs, result } = setup();
    type(result, 'Hockey', '60');
    act(() => result.current.onCalories(null, { value: '700' }));
    act(() => result.current.onNote(null, { value: 'won\n5-2' }));
    act(() => result.current.onSave());
    await waitFor(() => expect(location.hash).toBe('#/today'));
    const text = fs.files[`athletes/paul/log/${todayIso()}.md`] ?? '';
    expect(activitiesOf(text)).toMatchObject([{ name: 'Hockey', minutes: 60, calories: 700, note: 'won 5-2' }]);
    expect(toast.showToast).toHaveBeenCalledWith('Hockey added');
  });

  it('a double tap in the same tick saves one line', async () => {
    const { fs, result } = setup();
    type(result, 'Run', '20');
    act(() => {
      result.current.onSave();
      result.current.onSave();
    });
    await waitFor(() => expect(location.hash).toBe('#/today'));
    expect(activitiesOf(fs.files[`athletes/paul/log/${todayIso()}.md`] ?? '')).toHaveLength(1);
  });

  it('refuses a name the coach would read differently, before anything is written', () => {
    const { fs, result } = setup();
    type(result, 'Run 5min — hi', '30');
    act(() => result.current.onSave());
    expect(result.current.problems).toEqual(['nameRead']);
    expect(result.current.form.name).toBe('Run 5min — hi');
    expect(Object.keys(fs.files).some(f => f.includes('/log/'))).toBe(false);
  });

  it('shows "Not saved" and keeps the form when the write fails', async () => {
    const { result, store } = setup();
    vi.spyOn(store, 'appendActivity').mockRejectedValue(new Error('disk full'));
    type(result, 'Run', '30');
    act(() => result.current.onSave());
    await waitFor(() => expect(result.current.error).toBe('Not saved: disk full'));
    expect(result.current.form.name).toBe('Run');
  });
});
