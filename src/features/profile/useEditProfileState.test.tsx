import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, cleanup, renderHook, waitFor } from '@testing-library/react';
import type * as React from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import exercises from '../../../exercises.json';
import { EMPTY_PROFILE, parseProfile, serializeProfile } from '../../../lib/profile';
import { createFsStore, type WritableStore } from '../../../lib/store/fs-store';
import { memoryFs } from '../../../lib/store/memory-fs';
import type { ExerciseNames } from '../../../lib/types';
import { setSettings } from '../../shared/settings';
import { useEditProfileState } from './useEditProfileState';

const toast = vi.hoisted(() => ({ showToast: vi.fn() }));
vi.mock('../../toast', () => toast);

let store: WritableStore;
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
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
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
  it('fills the form from the saved profile, with the age of the typed date', async () => {
    const r = setup();
    await ready(r);
    expect(r.result.current.control._formValues).toEqual({
      birthDate: '15/06/1990',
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
});
