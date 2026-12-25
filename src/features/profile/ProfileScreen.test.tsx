import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import exercises from '../../../exercises.json';
import { EMPTY_PROFILE, serializeProfile } from '../../../lib/profile';
import { createFsStore, type WritableStore } from '../../../lib/store/fs-store';
import { memoryFs } from '../../../lib/store/memory-fs';
import type { ExerciseNames } from '../../../lib/types';
import { stubNoAnimation } from '../../ui/noAnimation';
import { setSettings } from '../../shared/settings';
import { ProfileScreen } from './ProfileScreen';

const PROFILE = serializeProfile({
  ...EMPTY_PROFILE,
  birthDate: '1990-06-15',
  heightCm: 180,
  goals: ['Bench 100 kg'],
  weights: [{ date: '2026-12-08', kg: 79.5 }],
});

beforeAll(stubNoAnimation);

let store: WritableStore;
beforeEach(() => {
  setSettings({ units: 'metric', leftHanded: false });
  store = createFsStore(
    memoryFs({ '.coach.json': JSON.stringify({ default_athlete: 'paul' }), 'athletes/paul/profile.md': PROFILE }),
    exercises as ExerciseNames,
  );
});
afterEach(cleanup);

function show(back: string | null = '#/more') {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={client}>
      <ProfileScreen store={store} back={back} />
    </QueryClientProvider>,
  );
}

describe('ProfileScreen', () => {
  it('is titled Profile, with Edit and a Back to More', async () => {
    show();
    expect(screen.getByRole('heading', { level: 1, name: 'Profile' })).toBeTruthy();
    expect(screen.getByRole('link', { name: 'Edit profile' }).getAttribute('data-href')).toBe('#/profile/edit');
    expect(screen.getByRole('link', { name: 'Back' }).getAttribute('data-href')).toBe('#/more');
    await screen.findByRole('region', { name: 'About you' });
  });

  it('has no Back from 1024 px, where the shell passes null', async () => {
    show(null);
    await screen.findByRole('region', { name: 'About you' });
    expect(screen.queryByRole('link', { name: 'Back' })).toBeNull();
  });

  it('lists the details, goals and entries', async () => {
    show();
    const about = await screen.findByRole('region', { name: 'About you' });
    expect(about.textContent).toContain('1990-06-15');
    expect(about.textContent).toContain('180 cm');
    expect(about.textContent).toContain('Bench 100 kg');
    const weight = screen.getByRole('region', { name: 'Bodyweight' });
    expect(weight.textContent).toContain("Dec. 8 '26");
    expect(weight.textContent).toContain('79.5 kg');
    expect(within(weight).getByRole('link', { name: "Edit Dec. 8 '26" }).getAttribute('data-href')).toBe(
      '#/profile/weight/2026-12-08',
    );
  });

  it('offers Add measurements when there are none', async () => {
    show();
    const m = await screen.findByRole('region', { name: 'Measurements' });
    expect(within(m).getByText('No entries yet.')).toBeTruthy();
    expect(within(m).getByRole('link', { name: 'Add measurements' }).getAttribute('href')).toBe(
      '#/profile/measurements/new',
    );
  });

  it('asks before deleting and then removes the entry', async () => {
    show();
    const weight = await screen.findByRole('region', { name: 'Bodyweight' });
    fireEvent.click(within(weight).getByRole('button', { name: "Delete Dec. 8 '26" }));
    const dialog = await screen.findByRole('dialog');
    expect(dialog.textContent).toContain("Delete Dec. 8 '26?");
    fireEvent.click(within(dialog).getByRole('button', { name: 'Delete' }));
    await waitFor(() =>
      expect(within(screen.getByRole('region', { name: 'Bodyweight' })).getByText('No entries yet.')).toBeTruthy(),
    );
  });

  it('says so when the file cannot be read', async () => {
    store.readProfileMd = () => Promise.reject(new Error('disk gone'));
    show();
    expect(await screen.findByText("Couldn't read your data: disk gone")).toBeTruthy();
  });
});
