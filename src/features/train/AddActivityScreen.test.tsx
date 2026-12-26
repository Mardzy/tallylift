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

function show(files: Record<string, string> = {}, day?: string) {
  const fs = memoryFs({ '.coach.json': JSON.stringify({ default_athlete: 'paul' }), ...files });
  const store = createFsStore(fs, {});
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  render(
    <QueryClientProvider client={client}>
      <AddActivityScreen store={store} back={day ? '#/today/calendar' : '#/today'} {...(day ? { day } : {})} />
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
    expect(screen.getByRole('link', { name: 'Back' }).getAttribute('data-href')).toBe('#/today');
    expect(screen.getByRole('link', { name: 'Cancel' }).getAttribute('href')).toBe('#/today');
  });

  it('starts on the day given by the calendar and goes back there, but not on a past one', async () => {
    const fs = show({}, '2099-03-04');
    type('Activity', 'Run');
    type('Minutes', '30');
    fireEvent.click(screen.getByRole('button', { name: 'Save' }));
    await waitFor(() => expect(location.hash).toBe('#/today/calendar/2099-03-04'));
    expect(Object.keys(fs.files).some(f => f.endsWith('/log/2099-03-04.md'))).toBe(true);
    cleanup();
    show({}, '2020-01-01');
    expect(screen.getByDisplayValue(todayIso())).toBeTruthy();
    cleanup();
    show({}, '2099-13-45');
    expect(screen.getByDisplayValue(todayIso())).toBeTruthy();
  });

  it('shows what is missing and writes nothing', async () => {
    const fs = show();
    fireEvent.click(screen.getByRole('button', { name: 'Save' }));
    expect(await screen.findByText('Give the activity a name')).toBeTruthy();
    expect(screen.getByText('Minutes must be a whole number from 1 to 1440')).toBeTruthy();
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

  it('shows no "Used before" until an activity has been logged', () => {
    show();
    expect(screen.queryByText('Used before')).toBeNull();
  });

  it('offers past activities as buttons; a tap fills the form', async () => {
    show({
      'athletes/paul/log/2026-12-01.md':
        '---\ndate: 2026-12-01\nsession: Cardio\nstatus: done\n---\n\n## Cardio\n- Hockey 60min — 700 kcal\n',
    });
    fireEvent.click(await screen.findByRole('button', { name: 'Hockey, 60 minutes last time' }));
    expect((screen.getByRole('textbox', { name: 'Activity' }) as HTMLInputElement).value).toBe('Hockey');
    expect((screen.getByRole('textbox', { name: 'Minutes' }) as HTMLInputElement).value).toBe('60');
    expect((screen.getByRole('textbox', { name: 'Calories (optional)' }) as HTMLInputElement).value).toBe('700');
  });

  it('reads "1 minute" in the singular, keeps a long name whole, and groups the buttons under their label', async () => {
    const long = 'Supercalifragilisticexpialidocious'.repeat(2);
    show({
      'athletes/paul/log/2026-12-01.md': `---\ndate: 2026-12-01\nsession: Cardio\nstatus: done\n---\n\n## Cardio\n- Plank 1min\n- ${long} 30min\n`,
    });
    expect(await screen.findByRole('button', { name: 'Plank, 1 minute last time' })).toBeTruthy();
    expect(screen.getByRole('button', { name: `${long}, 30 minutes last time` }).textContent).toBe(long);
    expect(screen.getByRole('group', { name: 'Used before' })).toBeTruthy();
  });
});
