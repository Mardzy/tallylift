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
import { EditProfileScreen } from './EditProfileScreen';

beforeAll(stubNoAnimation);
beforeEach(() => {
  history.replaceState(null, '', '#/profile/edit');
  setSettings({ units: 'metric', leftHanded: false });
});
afterEach(cleanup);

function show() {
  const store = createFsStore(
    memoryFs({
      '.coach.json': JSON.stringify({ default_athlete: 'paul' }),
      'athletes/paul/profile.md': serializeProfile({ ...EMPTY_PROFILE, heightCm: 180 }),
    }),
    exercises as ExerciseNames,
  );
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={client}>
      <EditProfileScreen store={store} />
    </QueryClientProvider>,
  );
}

describe('EditProfileScreen', () => {
  it('is titled Edit profile, with Back to Profile and Cancel', async () => {
    show();
    expect(screen.getByRole('heading', { level: 1, name: 'Edit profile' })).toBeTruthy();
    expect(screen.getByRole('link', { name: 'Back' }).getAttribute('href')).toBe('#/profile');
    expect((await screen.findByRole('link', { name: 'Cancel' })).getAttribute('href')).toBe('#/profile');
  });

  it('shows the error under the field, in the field message', async () => {
    show();
    const date = await screen.findByRole('textbox', { name: 'Date of birth' });
    fireEvent.change(date, { target: { value: '31/02/1990' } });
    fireEvent.click(screen.getByRole('button', { name: 'Save changes' }));
    expect((await screen.findByRole('alert')).textContent).toBe('Enter a real date as dd/mm/yyyy');
    expect(date.getAttribute('aria-describedby')).toContain(screen.getByRole('alert').id);
  });

  it('shows the age for a real date of birth, and the picker fills the field', async () => {
    show();
    const date = await screen.findByRole('textbox', { name: 'Date of birth' });
    fireEvent.change(date, { target: { value: '15/06/1990' } });
    await waitFor(() => expect(screen.getByText(/^Age: \d+$/)).toBeTruthy());
    fireEvent.change(document.querySelector('input[type="date"]')!, { target: { value: '1985-01-02' } });
    await waitFor(() => expect((date as HTMLInputElement).value).toBe('02/01/1985'));
  });

  it('has a Pick button and a height in cm', async () => {
    show();
    expect(await screen.findByRole('button', { name: 'Pick date of birth' })).toBeTruthy();
    expect((screen.getByRole('textbox', { name: 'Height (cm)' }) as HTMLInputElement).value).toBe('180');
  });
});
