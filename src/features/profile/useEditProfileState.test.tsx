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
import { profileKey } from './useProfileState';
import { useEditProfileState } from './useEditProfileState';

const toast = vi.hoisted(() => ({ showToast: vi.fn() }));
vi.mock('../../toast', () => toast);

let store: WritableStore;
let client: QueryClient;
beforeEach(() => {
  history.replaceState(null, '', '#/profile/edit');
  const profile = serializeProfile({
    ...EMPTY_PROFILE,
    birthDate: '1990-06-15',
    heightCm: 180,
    goals: ['Bench 100 kg'],
  });
  store = createFsStore(
    memoryFs({ '.coach.json': JSON.stringify({ default_athlete: 'paul' }), 'athletes/paul/profile.md': profile }),
    exercises as ExerciseNames,
  );
  setSettings({ units: 'metric', leftHanded: false });
  toast.showToast.mockClear();
});
afterEach(cleanup);

function setup() {
  client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const wrapper = ({ children }: { children: React.ReactNode }) => (
    <QueryClientProvider client={client}>{children}</QueryClientProvider>
  );
  return renderHook(() => useEditProfileState({ store }), { wrapper });
}

const saved = async () => parseProfile(await store.readProfileMd('paul'));
const ready = async (r: ReturnType<typeof setup>) => {
  await waitFor(() => expect(r.result.current.status).toBe('ready'));
  await waitFor(() => expect(r.result.current.control._formValues.goals).toBe('Bench 100 kg'));
};

describe('useEditProfileState', () => {
  it('keeps the form and the typed text when a later read fails', async () => {
    const r = setup();
    await ready(r);
    r.result.current.control._formValues.goals = 'typed';
    vi.spyOn(store, 'readProfileMd').mockRejectedValue(new Error('unreadable'));
    await act(() => client.invalidateQueries({ queryKey: profileKey }));
    await waitFor(() => expect(r.result.current.loadError).not.toBeNull());
    expect(r.result.current.status).toBe('ready');
    expect(r.result.current.control._formValues.goals).toBe('typed');
  });

  it('fills the form from the saved profile, with the age of the typed date', async () => {
    const r = setup();
    await ready(r);
    expect(r.result.current.control._formValues).toEqual({
      birthDate: '1990-06-15',
      height: '180',
      goals: 'Bench 100 kg',
    });
    expect(r.result.current.ageNote).toMatch(/^Age: \d+$/);
  });

  it('saves a valid form to profile.md, says so, and leaves the form without asking', async () => {
    const r = setup();
    await ready(r);
    act(() => {
      r.result.current.control._formValues.height = '182,5';
      r.result.current.control._formValues.goals = 'A\n B ';
    });
    await act(async () => r.result.current.submit());
    await waitFor(() => expect(location.hash).toBe('#/profile'));
    const profile = await saved();
    expect([profile.heightCm, profile.goals, profile.birthDate]).toEqual([182.5, ['A', 'B'], '1990-06-15']);
    expect(toast.showToast).toHaveBeenCalledWith('Profile saved');
  });

  it('saves nothing while a field is wrong', async () => {
    const r = setup();
    await ready(r);
    act(() => void (r.result.current.control._formValues.height = '30'));
    await act(async () => r.result.current.submit());
    expect((await saved()).heightCm).toBe(180);
    expect(location.hash).toBe('#/profile/edit');
  });

  it('says why a save failed and stays on the form', async () => {
    const r = setup();
    await ready(r);
    store.updateProfile = () => Promise.reject(new Error('read-only'));
    await act(async () => r.result.current.submit());
    await waitFor(() => expect(r.result.current.failure).toBe('Not saved: read-only'));
    expect(location.hash).toBe('#/profile/edit');
  });

  it('asks for imperial height in feet and inches', async () => {
    setSettings({ units: 'imperial' });
    const r = setup();
    await ready(r);
    expect(r.result.current.control._formValues.height).toBe(`5'10.9"`);
    expect(r.result.current.heightLimits).toMatchObject({ min: 35, max: 98, minText: `2'11"`, maxText: `8'2"` });
  });

  it('says the imperial height is too low, in feet and inches', async () => {
    setSettings({ units: 'imperial' });
    const r = setup();
    await ready(r);
    act(() => void (r.result.current.control._formValues.height = `1'0"`));
    await act(async () => r.result.current.submit());
    await waitFor(() => expect(r.result.current.control._formState.errors.height?.message).toBeDefined());
    const key = r.result.current.control._formState.errors.height?.message as FormMessageKey;
    expect(formMessage(key, r.result.current.heightLimits)).toBe(`Height is too low. Enter 2'11" to 8'2"`);
  });

  it('re-seeds from a refetch while the form is clean, and leaves typed text alone', async () => {
    const r = setup();
    await ready(r);
    const other = serializeProfile({
      ...EMPTY_PROFILE,
      birthDate: '1990-06-15',
      heightCm: 175,
      goals: ['Squat 140 kg'],
    });
    await store.updateProfile('paul', () => other);
    await act(async () => client.invalidateQueries({ queryKey: profileKey }));
    await waitFor(() => expect(r.result.current.control._formValues.goals).toBe('Squat 140 kg'));
    expect(r.result.current.control._formValues.height).toBe('175');

    await act(async () =>
      r.result.current.control
        .register('goals')
        .onChange({ target: { name: 'goals', value: 'Typed' }, type: 'change' }),
    );
    await store.updateProfile('paul', () =>
      serializeProfile({ ...EMPTY_PROFILE, birthDate: '1990-06-15', heightCm: 170, goals: ['Deadlift'] }),
    );
    await act(async () => client.invalidateQueries({ queryKey: profileKey }));
    await waitFor(() => expect(client.isFetching()).toBe(0));
    expect(r.result.current.control._formValues.goals).toBe('Typed');
  });
});
