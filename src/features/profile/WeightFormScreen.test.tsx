import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import exercises from '../../../exercises.json';
import { EMPTY_PROFILE, serializeProfile } from '../../../lib/profile';
import { createFsStore } from '../../../lib/store/fs-store';
import { memoryFs } from '../../../lib/store/memory-fs';
import type { ExerciseNames } from '../../../lib/types';
import { setSettings } from '../../shared/settings';
import { stubNoAnimation } from '../../ui/noAnimation';
import { WeightFormScreen } from './WeightFormScreen';

beforeAll(stubNoAnimation);
beforeEach(() => {
  history.replaceState(null, '', '#/profile/weight/new');
  setSettings({ units: 'metric', leftHanded: false });
});
afterEach(cleanup);

function show(date: string | null) {
  const store = createFsStore(
    memoryFs({
      '.coach.json': JSON.stringify({ default_athlete: 'paul' }),
      'athletes/paul/profile.md': serializeProfile({ ...EMPTY_PROFILE, weights: [{ date: '2026-12-01', kg: 80 }] }),
    }),
    exercises as ExerciseNames,
  );
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  render(
    <QueryClientProvider client={client}>
      <WeightFormScreen store={store} date={date} />
    </QueryClientProvider>,
  );
}

describe('WeightFormScreen', () => {
  it('is titled Add bodyweight, with Back to Profile, Cancel and Add entry', async () => {
    show(null);
    expect(screen.getByRole('heading', { level: 1, name: 'Add bodyweight' })).toBeTruthy();
    expect(screen.getByRole('link', { name: 'Back' }).getAttribute('data-href')).toBe('#/profile');
    expect((await screen.findByRole('link', { name: 'Cancel' })).getAttribute('href')).toBe('#/profile');
    expect(screen.getByRole('button', { name: 'Add entry' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Pick date' })).toBeTruthy();
  });

  it('is titled Edit bodyweight with the entry in the fields and Save changes', async () => {
    show('2026-12-01');
    expect(screen.getByRole('heading', { level: 1, name: 'Edit bodyweight' })).toBeTruthy();
    const weight = (await screen.findByRole('textbox', { name: 'Weight (kg)' })) as HTMLInputElement;
    await waitFor(() => expect(weight.value).toBe('80'));
    expect((screen.getByRole('textbox', { name: 'Date' }) as HTMLInputElement).value).toBe('01/12/2026');
    expect(screen.getByRole('button', { name: 'Save changes' })).toBeTruthy();
  });

  it('shows the weight error under the field, in the field message', async () => {
    show(null);
    const weight = await screen.findByRole('textbox', { name: 'Weight (kg)' });
    fireEvent.change(weight, { target: { value: '5' } });
    fireEvent.click(screen.getByRole('button', { name: 'Add entry' }));
    const alert = await screen.findByRole('alert');
    expect(alert.textContent).toBe('Weight is too low. Enter 20 to 400 kg');
    expect(weight.getAttribute('aria-describedby')).toContain(alert.id);
  });

  it('says No such entry for a date with no entry', async () => {
    show('2025-01-01');
    expect((await screen.findByText('No such entry.')).textContent).toBe('No such entry.');
  });
});
