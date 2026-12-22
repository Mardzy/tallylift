import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, cleanup, renderHook, waitFor } from '@testing-library/react';
import type * as React from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import exercises from '../../../exercises.json';
import { createFsStore, type WritableStore } from '../../../lib/store/fs-store';
import { memoryFs } from '../../../lib/store/memory-fs';
import type { ExerciseNames } from '../../../lib/types';
import { sampleFiles } from '../../data/sample';
import { setSettings } from '../../shared/settings';
import { useExerciseFormState } from './useExerciseFormState';

const toast = vi.hoisted(() => vi.fn());
vi.mock('../../toast', () => ({ showToast: toast }));

let store: WritableStore;
beforeEach(() => {
  toast.mockReset();
  window.location.hash = '#/exercises/new';
  setSettings({ units: 'metric', leftHanded: false });
  store = createFsStore(memoryFs({ ...sampleFiles }), exercises as ExerciseNames);
});
afterEach(cleanup);

async function setup(id: string | null) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const wrapper = ({ children }: { children: React.ReactNode }) => (
    <QueryClientProvider client={client}>{children}</QueryClientProvider>
  );
  const hook = renderHook(() => useExerciseFormState({ store, id, back: '#/exercises' }), { wrapper });
  expect(hook.result.current.status).toBe('loading');
  await waitFor(() => expect(hook.result.current.status).not.toBe('loading'));
  if (hook.result.current.status === 'ready' && id) {
    await waitFor(() => expect(hook.result.current.control._formValues.name).toBe(id));
  }
  return hook.result;
}

const type = (r: Awaited<ReturnType<typeof setup>>, values: Record<string, unknown>) =>
  act(() => void Object.assign(r.current.control._formValues, values));
const submit = (r: Awaited<ReturnType<typeof setup>>) => act(async () => r.current.submit());

describe('useExerciseFormState', () => {
  it('starts a new exercise blank, with Back going to the list', async () => {
    const r = await setup(null);
    expect(r.current.adding).toBe(true);
    expect(r.current.parent).toBe('#/exercises');
    expect(r.current.control._formValues).toMatchObject({ name: '', equipment: 'cable' });
  });

  it('fills the form from the exercise being edited, with Back going to its detail', async () => {
    const r = await setup('Cable Curl');
    expect(r.current.adding).toBe(false);
    expect(r.current.parent).toBe('#/exercises/Cable%20Curl');
    expect(r.current.control._formValues).toMatchObject({ name: 'Cable Curl', muscle: 'biceps' });
  });

  it('says an unknown exercise is missing', async () => {
    expect((await setup('Nope')).current.status).toBe('missing');
  });

  it('adds a custom exercise, says so and opens it without asking', async () => {
    const r = await setup(null);
    type(r, { name: 'Face Pull', cues: 'Elbows high\nPull to forehead' });
    await submit(r);
    await waitFor(() => expect(location.hash).toBe('#/exercises/Face%20Pull'));
    const saved = (await store.readExerciseNames())['Face Pull'];
    expect(saved).toMatchObject({ custom: true, cues: ['Elbows high', 'Pull to forehead'] });
    expect(toast).toHaveBeenCalledWith('Added Face Pull');
  });

  it('saves nothing while a field is wrong', async () => {
    const r = await setup(null);
    type(r, { name: 'cable curl' });
    await submit(r);
    await waitFor(() => expect(r.current.control._formState.errors.name?.message).toBe('form.exercise.nameTaken'));
    expect(location.hash).toBe('#/exercises/new');
    expect(Object.keys(await store.readExerciseNames())).not.toContain('cable curl');
  });

  it('renames keeping the id and the old name as an alias', async () => {
    const r = await setup('Cable Curl');
    type(r, { name: 'Cable Biceps Curl' });
    await submit(r);
    await waitFor(() => expect(location.hash).toBe('#/exercises/Cable%20Curl'));
    expect((await store.readExerciseNames())['Cable Curl']).toMatchObject({
      name: 'Cable Biceps Curl',
      aliases: expect.arrayContaining(['curl', 'Cable Curl']),
    });
    expect(toast).toHaveBeenCalledWith('Saved Cable Biceps Curl');
  });

  it('keeps equipment outside the option list when other fields are saved', async () => {
    await store.saveExercise('Sled Push', { name: 'Sled Push', kit: '', side: '', equipment: 'sled', custom: true });
    const r = await setup('Sled Push');
    type(r, { kit: 'heavy' });
    await submit(r);
    await waitFor(() => expect(location.hash).toBe('#/exercises/Sled%20Push'));
    expect((await store.readExerciseNames())['Sled Push']).toMatchObject({ equipment: 'sled', kit: 'heavy' });
  });

  it('says why a save failed and stays on the form', async () => {
    const r = await setup(null);
    store.saveExercise = () => Promise.reject(new Error('read-only'));
    type(r, { name: 'Face Pull' });
    await submit(r);
    await waitFor(() => expect(r.current.failure).toBe('Not saved: read-only'));
    expect(location.hash).toBe('#/exercises/new');
  });
});
