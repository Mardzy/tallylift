import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { exerciseNames } from '../../../lib/exercise-catalog';
import { createFsStore, type WritableStore } from '../../../lib/store/fs-store';
import { memoryFs } from '../../../lib/store/memory-fs';
import { sampleFiles } from '../../data/sample';
import { trackHistory } from '../../shared/forms';
import { setSettings } from '../../shared/settings';
import { stubNoAnimation } from '../../ui/noAnimation';
import { ExerciseFormScreen } from './ExerciseFormScreen';

beforeAll(stubNoAnimation);

const settle = () => new Promise(done => setTimeout(done, 80));

let store: WritableStore;
beforeEach(() => {
  window.location.hash = '#/exercises/new';
  setSettings({ units: 'metric', leftHanded: false });
  store = createFsStore(memoryFs({ ...sampleFiles }), exerciseNames);
});
afterEach(cleanup);

function show(id: string | null, back: string | null = id ? `#/exercises/${encodeURIComponent(id)}` : '#/exercises') {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={client}>
      <ExerciseFormScreen store={store} id={id} back={back} />
    </QueryClientProvider>,
  );
}

describe('ExerciseFormScreen', () => {
  it('is titled Add exercise, with Back and Cancel to the list and an Add exercise button', async () => {
    show(null);
    expect(await screen.findByRole('button', { name: 'Add exercise' })).toBeTruthy();
    expect(screen.getByRole('heading', { level: 1, name: 'Add exercise' })).toBeTruthy();
    expect(screen.getByRole('link', { name: 'Back' }).getAttribute('data-href')).toBe('#/exercises');
    expect(screen.getByRole('link', { name: 'Cancel' }).getAttribute('href')).toBe('#/exercises');
  });

  it('is titled Edit exercise, filled in, with Cancel back to the detail and a Save changes button', async () => {
    show('Cable Curl');
    expect(await screen.findByRole('button', { name: 'Save changes' })).toBeTruthy();
    expect(screen.getByRole('heading', { level: 1, name: 'Edit exercise' })).toBeTruthy();
    await waitFor(() => expect((screen.getByLabelText(/^Name/) as HTMLInputElement).value).toBe('Cable Curl'));
    expect(screen.getByRole('link', { name: 'Cancel' }).getAttribute('href')).toBe('#/exercises/Cable%20Curl');
  });

  it('says which fields are wrong, in the same words as before, and stays on the form', async () => {
    show(null);
    fireEvent.click(await screen.findByRole('button', { name: 'Add exercise' }));
    expect(await screen.findByText('Name is required')).toBeTruthy();
    fireEvent.change(screen.getByLabelText(/^Name/), { target: { value: 'cable curl' } });
    fireEvent.click(screen.getByRole('button', { name: 'Add exercise' }));
    expect(await screen.findByText(/already exists/)).toBeTruthy();
    fireEvent.change(screen.getByLabelText(/^Name/), { target: { value: 'Fresh' } });
    fireEvent.change(screen.getByLabelText(/^Form links/), { target: { value: 'nonsense' } });
    fireEvent.click(screen.getByRole('button', { name: 'Add exercise' }));
    expect(await screen.findByText(/is not a link/)).toBeTruthy();
    expect(location.hash).toBe('#/exercises/new');
  });

  it.each(['Back Squat', 'barbell   squat'])('refuses %j, which another exercise answers to', async name => {
    show(null);
    fireEvent.change(await screen.findByLabelText(/^Name/), { target: { value: name } });
    fireEvent.click(screen.getByRole('button', { name: 'Add exercise' }));
    expect(await screen.findByText(/already exists/)).toBeTruthy();
    expect(location.hash).toBe('#/exercises/new');
  });

  it('refuses another exercise’s name typed as an alias', async () => {
    show(null);
    fireEvent.change(await screen.findByLabelText(/^Name/), { target: { value: 'Fresh' } });
    fireEvent.change(screen.getByLabelText(/^Aliases/), { target: { value: 'fresh one, back squat' } });
    fireEvent.click(screen.getByRole('button', { name: 'Add exercise' }));
    expect(await screen.findByText('Another exercise already uses one of these')).toBeTruthy();
    expect(location.hash).toBe('#/exercises/new');
  });

  it('has no Back when the shell shows none', async () => {
    show('Cable Curl', null);
    expect(await screen.findByRole('button', { name: 'Save changes' })).toBeTruthy();
    expect(screen.queryByRole('link', { name: 'Back' })).toBeNull();
  });

  it('asks before a changed form is left, and Keep editing stays', async () => {
    trackHistory();
    await act(async () => {
      history.pushState(null, '', '#/exercises');
      await settle();
      history.pushState(null, '', '#/exercises/new');
      await settle();
    });
    show(null);
    fireEvent.change(await screen.findByLabelText(/^Name/), { target: { value: 'Face Pull' } });
    await act(async () => {
      history.back();
      await settle();
    });
    expect(await screen.findByRole('dialog', { name: 'Discard your changes?' })).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Keep editing' }));
    expect(location.hash).toBe('#/exercises/new');
    expect((screen.getByLabelText(/^Name/) as HTMLInputElement).value).toBe('Face Pull');
  });

  it('shows an empty box for equipment outside the list, until one is chosen', async () => {
    await store.saveExercise('Sled Push', { name: 'Sled Push', kit: '', side: '', equipment: 'sled', custom: true });
    show('Sled Push');
    await waitFor(() => expect((screen.getByLabelText(/^Name/) as HTMLInputElement).value).toBe('Sled Push'));
    expect((screen.getByRole('combobox', { name: 'Equipment' }) as HTMLInputElement).value).toBe('');
  });

  it('says there is no such exercise for an unknown id', async () => {
    show('Nope');
    expect(await screen.findByText('No such exercise')).toBeTruthy();
    expect(screen.getByRole('link', { name: 'All exercises' })).toBeTruthy();
  });
});
