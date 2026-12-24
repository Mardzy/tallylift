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
import { MeasurementFormScreen } from './MeasurementFormScreen';

beforeAll(stubNoAnimation);
beforeEach(() => {
  history.replaceState(null, '', '#/profile/measurements/new');
  setSettings({ units: 'metric', leftHanded: false });
});
afterEach(cleanup);

function show(date: string | null) {
  const store = createFsStore(
    memoryFs({
      '.coach.json': JSON.stringify({ default_athlete: 'paul' }),
      'athletes/paul/profile.md': serializeProfile({
        ...EMPTY_PROFILE,
        measurements: [{ date: '2026-12-01', waist: 85 }],
      }),
    }),
    exercises as ExerciseNames,
  );
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  render(
    <QueryClientProvider client={client}>
      <MeasurementFormScreen store={store} date={date} />
    </QueryClientProvider>,
  );
}

describe('MeasurementFormScreen', () => {
  it('is titled Add measurements, with Back, Cancel, the note, ten fields and Add entry', async () => {
    show(null);
    expect(screen.getByRole('heading', { level: 1, name: 'Add measurements' })).toBeTruthy();
    expect(screen.getByRole('link', { name: 'Back' }).getAttribute('data-href')).toBe('#/profile');
    expect((await screen.findByRole('link', { name: 'Cancel' })).getAttribute('href')).toBe('#/profile');
    expect(screen.getByText('All fields are optional. Enter only what you measured.')).toBeTruthy();
    expect(screen.getAllByRole('textbox')).toHaveLength(11);
    expect(screen.getByRole('textbox', { name: 'Waist (cm)' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Add entry' })).toBeTruthy();
  });

  it('is titled Edit measurements with the entry in the fields and Save changes', async () => {
    show('2026-12-01');
    expect(screen.getByRole('heading', { level: 1, name: 'Edit measurements' })).toBeTruthy();
    const waist = (await screen.findByRole('textbox', { name: 'Waist (cm)' })) as HTMLInputElement;
    await waitFor(() => expect(waist.value).toBe('85'));
    expect(screen.getByRole('button', { name: 'Save changes' })).toBeTruthy();
  });

  it('shows the field error under that field, and asks for one measurement when all are blank', async () => {
    show(null);
    const neck = await screen.findByRole('textbox', { name: 'Neck (cm)' });
    fireEvent.change(neck, { target: { value: '5' } });
    fireEvent.click(screen.getByRole('button', { name: 'Add entry' }));
    const alert = await screen.findByRole('alert');
    expect(alert.textContent).toBe('Measurement is too low. Enter 10 to 250 cm');
    expect(neck.getAttribute('aria-describedby')).toContain(alert.id);
    fireEvent.change(neck, { target: { value: '' } });
    fireEvent.click(screen.getByRole('button', { name: 'Add entry' }));
    expect((await screen.findByText('Enter at least one measurement')).textContent).toBeTruthy();
  });

  it('says No such entry for a date with no entry', async () => {
    show('2025-01-01');
    expect((await screen.findByText('No such entry.')).textContent).toBe('No such entry.');
  });
});
