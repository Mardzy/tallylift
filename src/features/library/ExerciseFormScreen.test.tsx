import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import exercises from '../../../exercises.json';
import { createFsStore, type WritableStore } from '../../../lib/store/fs-store';
import { memoryFs } from '../../../lib/store/memory-fs';
import type { ExerciseNames } from '../../../lib/types';
import { sampleFiles } from '../../data/sample';
import { setSettings } from '../../shared/settings';
import { stubNoAnimation } from '../../ui/noAnimation';
import { ExerciseFormScreen } from './ExerciseFormScreen';

beforeAll(stubNoAnimation);

let store: WritableStore;
beforeEach(() => {
  window.location.hash = '#/exercises/new';
  setSettings({ units: 'metric', leftHanded: false });
  store = createFsStore(memoryFs({ ...sampleFiles }), exercises as ExerciseNames);
});
afterEach(cleanup);

function show(id: string | null) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={client}>
      <ExerciseFormScreen store={store} id={id} />
    </QueryClientProvider>,
  );
}

describe('ExerciseFormScreen', () => {
  it('is titled Add exercise, with Back and Cancel to the list and an Add exercise button', async () => {
    show(null);
    expect(await screen.findByRole('button', { name: 'Add exercise' })).toBeTruthy();
    expect(screen.getByRole('heading', { level: 1, name: 'Add exercise' })).toBeTruthy();
    expect(screen.getByRole('link', { name: 'Back' }).getAttribute('href')).toBe('#/exercises');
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

  it('says there is no such exercise for an unknown id', async () => {
    show('Nope');
    expect(await screen.findByText('No such exercise')).toBeTruthy();
    expect(screen.getByRole('link', { name: 'All exercises' })).toBeTruthy();
  });
});
