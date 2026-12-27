import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, cleanup, renderHook, waitFor } from '@testing-library/react';
import type * as React from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { activitiesOf } from '../../../lib/cardio';
import { addDays, todayIso } from '../../../lib/dates';
import { createFsStore } from '../../../lib/store/fs-store';
import { memoryFs } from '../../../lib/store/memory-fs';
import { trackHistory } from '../../shared/forms';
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

function setup(back: string | null = null, files: Record<string, string> = {}) {
  const fs = memoryFs({ '.coach.json': JSON.stringify({ default_athlete: 'paul' }), ...files });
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

  describe('names used before', () => {
    const day = (date: string, cardio: string) =>
      `---\ndate: ${date}\nsession: Cardio\nstatus: done\n---\n\n## Cardio\n${cardio}\n`;
    const files = {
      'athletes/paul/log/2026-12-01.md': day('2026-12-01', '- Hockey 60min — 700 kcal\n- Spin 45min'),
      'athletes/paul/log/2026-12-05.md': day('2026-12-05', '- hockey 90min — 800 kcal, won'),
    };

    it("offers each name once, most recent first, with last time's minutes", async () => {
      const { result } = setup(null, files);
      await waitFor(() => expect(result.current.remembered).toHaveLength(2));
      expect(result.current.remembered.map(a => [a.name, a.minutes])).toEqual([
        ['hockey', 90],
        ['Spin', 45],
      ]);
    });

    it('a pick fills the name, minutes and calories, clears problems, and saves as typed', async () => {
      const { fs, result } = setup(null, files);
      await waitFor(() => expect(result.current.remembered).toHaveLength(2));
      act(() => result.current.onSave()); // problems first
      expect(result.current.problems).toEqual(['name', 'minutes']);
      act(() => result.current.onPick(result.current.remembered[0]!));
      expect(result.current.form).toMatchObject({ name: 'hockey', minutes: '90', calories: '800' });
      expect(result.current.problems).toEqual([]);
      act(() => result.current.onSave());
      await waitFor(() => expect(location.hash).toBe('#/today'));
      expect(fs.files[`athletes/paul/log/${todayIso()}.md`]).toContain('- hockey 90min — 800 kcal');
    });

    it('a pick of an activity without calories empties the calories field', async () => {
      const { result } = setup(null, files);
      await waitFor(() => expect(result.current.remembered).toHaveLength(2));
      act(() => result.current.onCalories(null, { value: '999' }));
      act(() => result.current.onPick(result.current.remembered[1]!));
      expect(result.current.form).toMatchObject({ name: 'Spin', minutes: '45', calories: '' });
    });
  });

  describe('a day ahead (#572)', () => {
    const plan = (date: string, session: string) =>
      `---\ndate: ${date}\nsession: ${session}\nstatus: planned\n---\n\n## Plan\n- Cable Curl: 20 x 10\n`;
    const d1 = addDays(todayIso(), 1);
    const d2 = addDays(todayIso(), 2);
    const file = (d: string) => `athletes/paul/log/${d}.md`;

    it('a day with nothing planned just gets the activity', async () => {
      const { fs, result } = setup();
      type(result, 'Run', '30');
      act(() => result.current.onDate(null, { value: d1 }));
      act(() => result.current.onSave());
      await waitFor(() => expect(location.hash).toBe('#/today'));
      expect(activitiesOf(fs.files[file(d1)] ?? '')).toHaveLength(1);
      expect(toast.showToast).toHaveBeenCalledWith('Run added');
    });

    it('says which session it will move, then moves it and every later plan before writing the activity', async () => {
      const files = { [file(d1)]: plan(d1, 'Push A'), [file(d2)]: plan(d2, 'Pull A') };
      const { fs, result } = setup(null, files);
      act(() => result.current.onDate(null, { value: d1 }));
      await waitFor(() => expect(result.current.planned).toBe('Push A'));
      type(result, 'Spin', '45');
      act(() => result.current.onSave());
      await waitFor(() => expect(location.hash).toBe('#/today'));
      expect(activitiesOf(fs.files[file(d1)] ?? '')).toMatchObject([{ name: 'Spin' }]);
      expect(fs.files[file(d1)]).not.toContain('## Plan');
      expect(fs.files[file(d2)]).toContain('session: Push A');
      expect(fs.files[file(addDays(todayIso(), 3))]).toContain('session: Pull A');
      expect(toast.showToast).toHaveBeenCalledWith('Spin added. Push A moved along.');
    });

    it("today's own plan is not moved by today's activity", async () => {
      const today = todayIso();
      const { fs, result } = setup(null, { [file(today)]: plan(today, 'Legs A') });
      type(result, 'Run', '20');
      act(() => result.current.onSave());
      await waitFor(() => expect(location.hash).toBe('#/today'));
      expect(fs.files[file(today)]).toContain('## Plan');
      expect(result.current.planned).toBeNull();
    });

    it('refuses a past or empty day, writing nothing', () => {
      const { fs, result } = setup();
      type(result, 'Run', '20');
      act(() => result.current.onDate(null, { value: addDays(todayIso(), -1) }));
      act(() => result.current.onSave());
      expect(result.current.problems).toEqual(['date']);
      act(() => result.current.onDate(null, { value: '' }));
      expect(result.current.problems).toEqual([]);
      act(() => result.current.onSave());
      expect(result.current.problems).toEqual(['date']);
      expect(Object.keys(fs.files).some(f => f.includes('/log/'))).toBe(false);
    });

    it('writes no activity when a plan cannot move', async () => {
      const { fs, result, store } = setup(null, { [file(d1)]: plan(d1, 'Push A') });
      vi.spyOn(store, 'movePlan').mockResolvedValue('has_sets');
      act(() => result.current.onDate(null, { value: d1 }));
      await waitFor(() => expect(result.current.planned).toBe('Push A'));
      type(result, 'Run', '30');
      act(() => result.current.onSave());
      await waitFor(() => expect(result.current.error).toContain('activity was not saved'));
      expect(activitiesOf(fs.files[file(d1)] ?? '')).toHaveLength(0);
    });
  });

  it('asks before a changed form is left, and not after saving (#938)', async () => {
    trackHistory();
    const { result } = setup();
    const open = async (hash: string) => {
      history.pushState(null, '', hash);
      await act(() => new Promise(done => setTimeout(done, 80)));
    };
    await open('#/activity');
    type(result, 'Spin', '45');
    await open('#/history');
    expect(result.current.guard.prompting).toBe(true);
    expect(location.hash).toBe('#/activity');
    act(() => result.current.guard.stay());
    act(() => result.current.onSave());
    await waitFor(() => expect(location.hash).toBe('#/today'));
    expect(result.current.guard.prompting).toBe(false);
  });
});
