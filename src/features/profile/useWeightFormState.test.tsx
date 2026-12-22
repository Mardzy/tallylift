import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, cleanup, renderHook, waitFor } from '@testing-library/react';
import type * as React from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import exercises from '../../../exercises.json';
import { EMPTY_PROFILE, parseProfile, serializeProfile } from '../../../lib/profile';
import { createFsStore, type WritableStore } from '../../../lib/store/fs-store';
import { memoryFs } from '../../../lib/store/memory-fs';
import type { ExerciseNames } from '../../../lib/types';
import { formMessage, type FormMessageKey } from '../../shared/forms';
import { setSettings } from '../../shared/settings';
import { useWeightFormState } from './useWeightFormState';

const toast = vi.hoisted(() => ({ showToast: vi.fn() }));
vi.mock('../../toast', () => toast);

let store: WritableStore;
beforeEach(() => {
  history.replaceState(null, '', '#/profile/weight/new');
  store = createFsStore(
    memoryFs({
      '.coach.json': JSON.stringify({ default_athlete: 'paul' }),
      'athletes/paul/profile.md': serializeProfile({
        ...EMPTY_PROFILE,
        weights: [
          { date: '2026-12-08', kg: 79.5 },
          { date: '2026-12-01', kg: 80 },
        ],
      }),
    }),
    exercises as ExerciseNames,
  );
  setSettings({ units: 'metric', leftHanded: false });
  toast.showToast.mockClear();
});
afterEach(cleanup);

function setup(date: string | null) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const wrapper = ({ children }: { children: React.ReactNode }) => (
    <QueryClientProvider client={client}>{children}</QueryClientProvider>
  );
  return renderHook(() => useWeightFormState({ store, date }), { wrapper });
}

const weights = async () => parseProfile(await store.readProfileMd('paul')).weights;
const ready = async (r: ReturnType<typeof setup>) => {
  await waitFor(() => expect(r.result.current.status).toBe('ready'));
  await waitFor(() => expect(r.result.current.control._formValues.date).not.toBe(''));
};
const type = (r: ReturnType<typeof setup>, values: { date?: string; weight?: string }) =>
  act(() => void Object.assign(r.result.current.control._formValues, values));
const errorText = (r: ReturnType<typeof setup>, name: 'date' | 'weight') => {
  const { message } = r.result.current.control._formState.errors[name] ?? {};
  return formMessage(message as FormMessageKey | undefined, r.result.current.weightLimits);
};

describe('useWeightFormState', () => {
  it('adds an entry: starts on today, saves in kg, says so and leaves without asking', async () => {
    const r = setup(null);
    await ready(r);
    expect(r.result.current.editing).toBe(false);
    expect(r.result.current.control._formValues.weight).toBe('');
    type(r, { date: '05/12/2026', weight: '81,5' });
    await act(async () => r.result.current.submit());
    await waitFor(() => expect(location.hash).toBe('#/profile'));
    expect(await weights()).toEqual([
      { date: '2026-12-08', kg: 79.5 },
      { date: '2026-12-05', kg: 81.5 },
      { date: '2026-12-01', kg: 80 },
    ]);
    expect(toast.showToast).toHaveBeenCalledWith('Entry added');
  });

  it('edits an entry: fills the form, and replaces the entry even when its date changes', async () => {
    const r = setup('2026-12-08');
    await ready(r);
    expect(r.result.current.editing).toBe(true);
    expect(r.result.current.control._formValues).toEqual({ date: '08/12/2026', weight: '79.5' });
    type(r, { date: '09/12/2026', weight: '78' });
    await act(async () => r.result.current.submit());
    await waitFor(() => expect(location.hash).toBe('#/profile'));
    expect(await weights()).toEqual([
      { date: '2026-12-09', kg: 78 },
      { date: '2026-12-01', kg: 80 },
    ]);
    expect(toast.showToast).toHaveBeenCalledWith('Entry saved');
  });

  it('keeps the date of the entry being edited without calling it a duplicate', async () => {
    const r = setup('2026-12-08');
    await ready(r);
    type(r, { weight: '79' });
    await act(async () => r.result.current.submit());
    await waitFor(() => expect(location.hash).toBe('#/profile'));
    expect((await weights())[0]).toEqual({ date: '2026-12-08', kg: 79 });
  });

  it('refuses a date that already has an entry, and saves nothing', async () => {
    const r = setup(null);
    await ready(r);
    type(r, { date: '01/12/2026', weight: '81' });
    await act(async () => r.result.current.submit());
    await waitFor(() => expect(errorText(r, 'date')).toBe('There is already an entry for that date. Edit it instead.'));
    expect(await weights()).toHaveLength(2);
    expect(location.hash).toBe('#/profile/weight/new');
  });

  it('says a weight is out of range or has too many decimals, with the limits', async () => {
    const r = setup(null);
    await ready(r);
    type(r, { date: '05/12/2026', weight: '5' });
    await act(async () => r.result.current.submit());
    await waitFor(() => expect(errorText(r, 'weight')).toBe('Weight is too low. Enter 20 to 400 kg'));
    type(r, { weight: '80.55' });
    await act(async () => r.result.current.submit());
    await waitFor(() => expect(errorText(r, 'weight')).toBe('Weight can have at most one decimal place'));
    expect(await weights()).toHaveLength(2);
  });

  it('takes and shows lb when Units is imperial, and files kg', async () => {
    setSettings({ units: 'imperial' });
    const r = setup(null);
    await ready(r);
    expect(r.result.current.weightLabel).toBe('Weight (lb)');
    type(r, { date: '05/12/2026', weight: '175' });
    await act(async () => r.result.current.submit());
    await waitFor(() => expect(location.hash).toBe('#/profile'));
    expect((await weights())[1]).toEqual({ date: '2026-12-05', kg: 79.38 });
  });

  it('says why a save failed and stays on the form', async () => {
    const r = setup(null);
    await ready(r);
    type(r, { date: '05/12/2026', weight: '81' });
    store.updateProfile = () => Promise.reject(new Error('read-only'));
    await act(async () => r.result.current.submit());
    await waitFor(() => expect(r.result.current.failure).toBe('Not saved: read-only'));
    expect(location.hash).toBe('#/profile/weight/new');
  });

  it('is missing when editing a date with no entry', async () => {
    const r = setup('2025-01-01');
    await waitFor(() => expect(r.result.current.status).toBe('missing'));
  });
});
