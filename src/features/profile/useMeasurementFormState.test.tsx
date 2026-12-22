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
import { useMeasurementFormState } from './useMeasurementFormState';

const toast = vi.hoisted(() => ({ showToast: vi.fn() }));
vi.mock('../../toast', () => toast);

let store: WritableStore;
beforeEach(() => {
  history.replaceState(null, '', '#/profile/measurements/new');
  store = createFsStore(
    memoryFs({
      '.coach.json': JSON.stringify({ default_athlete: 'paul' }),
      'athletes/paul/profile.md': serializeProfile({
        ...EMPTY_PROFILE,
        measurements: [
          { date: '2026-12-08', waist: 84, neck: 38 },
          { date: '2026-12-01', waist: 85 },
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
  return renderHook(() => useMeasurementFormState({ store, date }), { wrapper });
}

const entries = async () => parseProfile(await store.readProfileMd('paul')).measurements;
const ready = async (r: ReturnType<typeof setup>) => {
  await waitFor(() => expect(r.result.current.status).toBe('ready'));
  await waitFor(() => expect(r.result.current.control._formValues.date).not.toBe(''));
};
const type = (r: ReturnType<typeof setup>, values: Record<string, string>) =>
  act(() => void Object.assign(r.result.current.control._formValues, values));
const errorText = (r: ReturnType<typeof setup>, name: string) => {
  const errors = r.result.current.control._formState.errors as Record<string, { message?: string } | undefined>;
  return formMessage(errors[name]?.message as FormMessageKey | undefined, r.result.current.limits);
};

describe('useMeasurementFormState', () => {
  it('adds an entry with only the fields filled, in cm, and leaves without asking', async () => {
    const r = setup(null);
    await ready(r);
    expect(r.result.current.editing).toBe(false);
    type(r, { date: '05/12/2026', waist: '83,5' });
    await act(async () => r.result.current.submit());
    await waitFor(() => expect(location.hash).toBe('#/profile'));
    expect(await entries()).toEqual([
      { date: '2026-12-08', waist: 84, neck: 38 },
      { date: '2026-12-05', waist: 83.5 },
      { date: '2026-12-01', waist: 85 },
    ]);
    expect(toast.showToast).toHaveBeenCalledWith('Measurements added');
  });

  it('edits an entry: fills the form, drops a field that was cleared, and moves the date', async () => {
    const r = setup('2026-12-08');
    await ready(r);
    expect(r.result.current.editing).toBe(true);
    expect(r.result.current.control._formValues).toMatchObject({
      date: '08/12/2026',
      waist: '84',
      neck: '38',
      calf: '',
    });
    type(r, { date: '09/12/2026', neck: '' });
    await act(async () => r.result.current.submit());
    await waitFor(() => expect(location.hash).toBe('#/profile'));
    expect(await entries()).toEqual([
      { date: '2026-12-09', waist: 84 },
      { date: '2026-12-01', waist: 85 },
    ]);
    expect(toast.showToast).toHaveBeenCalledWith('Measurements saved');
  });

  it('asks for at least one measurement and saves nothing', async () => {
    const r = setup(null);
    await ready(r);
    type(r, { date: '05/12/2026' });
    await act(async () => r.result.current.submit());
    await waitFor(() => expect(r.result.current.failure).toBe('Enter at least one measurement'));
    expect(await entries()).toHaveLength(2);
    expect(location.hash).toBe('#/profile/measurements/new');
  });

  it('refuses a date that already has an entry', async () => {
    const r = setup(null);
    await ready(r);
    type(r, { date: '01/12/2026', waist: '80' });
    await act(async () => r.result.current.submit());
    await waitFor(() => expect(errorText(r, 'date')).toBe('There is already an entry for that date. Edit it instead.'));
    expect(await entries()).toHaveLength(2);
  });

  it('says which field is out of range or has too many decimals, with the limits', async () => {
    const r = setup(null);
    await ready(r);
    type(r, { date: '05/12/2026', neck: '5', calf: '40.55' });
    await act(async () => r.result.current.submit());
    await waitFor(() => expect(errorText(r, 'neck')).toBe('Measurement is too low. Enter 10 to 250 cm'));
    expect(errorText(r, 'calf')).toBe('Use at most one decimal place');
    expect(await entries()).toHaveLength(2);
  });

  it('takes and shows inches when Units is imperial, and files cm', async () => {
    setSettings({ units: 'imperial' });
    const r = setup(null);
    await ready(r);
    expect(r.result.current.unit).toBe('in');
    type(r, { date: '05/12/2026', waist: '32' });
    await act(async () => r.result.current.submit());
    await waitFor(() => expect(location.hash).toBe('#/profile'));
    expect((await entries())[1]).toEqual({ date: '2026-12-05', waist: 81.28 });
  });

  it('says why a save failed and stays on the form', async () => {
    const r = setup(null);
    await ready(r);
    type(r, { date: '05/12/2026', waist: '80' });
    store.updateProfile = () => Promise.reject(new Error('read-only'));
    await act(async () => r.result.current.submit());
    await waitFor(() => expect(r.result.current.failure).toBe('Not saved: read-only'));
    expect(location.hash).toBe('#/profile/measurements/new');
  });

  it('is missing when editing a date with no entry', async () => {
    const r = setup('2025-01-01');
    await waitFor(() => expect(r.result.current.status).toBe('missing'));
  });
});
