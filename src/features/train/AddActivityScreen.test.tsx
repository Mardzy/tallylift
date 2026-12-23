import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { activitiesOf } from '../../../lib/cardio';
import { todayIso } from '../../../lib/dates';
import { createFsStore } from '../../../lib/store/fs-store';
import { memoryFs } from '../../../lib/store/memory-fs';
import { setSettings } from '../../shared/settings';
import { stubNoAnimation } from '../../ui/noAnimation';
import { AddActivityScreen } from './AddActivityScreen';

beforeAll(stubNoAnimation);
beforeEach(() => setSettings({ units: 'metric', leftHanded: false }));
afterEach(cleanup);

function show() {
  const fs = memoryFs({ '.coach.json': JSON.stringify({ default_athlete: 'paul' }) });
  const store = createFsStore(fs, {});
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  render(
    <QueryClientProvider client={client}>
      <AddActivityScreen store={store} back="#/today" />
    </QueryClientProvider>,
  );
  return fs;
}

const type = (label: string, value: string) =>
  fireEvent.change(screen.getByRole(label === 'Notes (optional)' ? 'textbox' : 'textbox', { name: label }), {
    target: { value },
  });

describe('AddActivityScreen', () => {
  it('is titled Add activity, with Back and Cancel to Train', () => {
    show();
    expect(screen.getByRole('heading', { level: 1, name: 'Add activity' })).toBeTruthy();
    expect(screen.getByRole('link', { name: 'Back' }).getAttribute('href')).toBe('#/today');
    expect(screen.getByRole('link', { name: 'Cancel' }).getAttribute('href')).toBe('#/today');
  });

  it('shows what is missing and writes nothing', async () => {
    const fs = show();
    fireEvent.click(screen.getByRole('button', { name: 'Save' }));
    expect(await screen.findByText('Give the activity a name')).toBeTruthy();
    expect(screen.getByText('Minutes must be a whole number, 1 or more')).toBeTruthy();
    expect(Object.keys(fs.files).some(f => f.includes('/log/'))).toBe(false);
  });

  it("saves today's activity in the day's Cardio, in the coach's format", async () => {
    const fs = show();
    type('Activity', 'Spin');
    type('Minutes', '45');
    type('Calories (optional)', '520');
    type('Notes (optional)', 'hard class');
    fireEvent.click(screen.getByRole('button', { name: 'Save' }));
    await waitFor(() => expect(fs.files[`athletes/paul/log/${todayIso()}.md`]).toBeTruthy());
    expect(fs.files[`athletes/paul/log/${todayIso()}.md`]).toContain('- Spin 45min — 520 kcal, hard class');
    expect(activitiesOf(fs.files[`athletes/paul/log/${todayIso()}.md`] ?? '')).toHaveLength(1);
  });
});
