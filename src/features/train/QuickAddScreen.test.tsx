import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { createFsStore } from '../../../lib/store/fs-store';
import { memoryFs } from '../../../lib/store/memory-fs';
import type { ExerciseNames } from '../../../lib/types';
import { setSettings } from '../../shared/settings';
import { stubNoAnimation } from '../../ui/noAnimation';
import { QuickAddScreen } from './QuickAddScreen';

const names: ExerciseNames = { Bench: { name: 'Bench', kit: '', side: '' } };

beforeAll(stubNoAnimation);
beforeEach(() => setSettings({ units: 'metric', leftHanded: false }));
afterEach(cleanup);

function show(back: string | null = '#/more') {
  const store = createFsStore(memoryFs({ '.coach.json': JSON.stringify({ default_athlete: 'paul' }) }), names);
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  render(
    <QueryClientProvider client={client}>
      <QuickAddScreen store={store} back={back} />
    </QueryClientProvider>,
  );
  return store;
}

describe('QuickAddScreen', () => {
  it('is titled Quick add, with Back, Cancel and Save set off until the set is typed', async () => {
    show('#/more');
    expect(screen.getByRole('heading', { level: 1, name: 'Quick add' })).toBeTruthy();
    expect(screen.getByRole('link', { name: 'Back' }).getAttribute('data-href')).toBe('#/more');
    expect((await screen.findByRole('link', { name: 'Cancel' })).getAttribute('href')).toBe('#/more');
    expect((screen.getByRole('button', { name: 'Save set' }) as HTMLButtonElement).disabled).toBe(true);
  });

  it('logs the typed set on the chosen day', async () => {
    const store = show();
    const weight = await screen.findByRole('textbox', { name: 'Weight (kg)' });
    fireEvent.change(screen.getByLabelText('Day'), { target: { value: '2026-12-01' } });
    fireEvent.change(weight, { target: { value: '20' } });
    fireEvent.change(screen.getByRole('textbox', { name: 'Reps' }), { target: { value: '9' } });
    fireEvent.click(screen.getByRole('button', { name: 'Save set' }));
    await waitFor(async () => expect((await store.readLogs('paul'))['2026-12-01']?.actual).toHaveLength(1));
  });

  it('says 0 reps in a message linked to the Reps field, gone once the reps are fixed (#753)', async () => {
    show();
    const reps = await screen.findByRole('textbox', { name: 'Reps' });
    fireEvent.change(screen.getByRole('textbox', { name: 'Weight (kg)' }), { target: { value: '60' } });
    fireEvent.change(reps, { target: { value: '0' } });
    const message = await screen.findByText('Reps must be 1 or more');
    expect(reps.getAttribute('aria-describedby')?.split(' ')).toContain(message.id);
    expect(reps.getAttribute('aria-invalid')).toBe('true');
    fireEvent.change(reps, { target: { value: '7' } });
    await waitFor(() => expect(screen.queryByText('Reps must be 1 or more')).toBeNull());
  });

  it('says a future day is not allowed in a message linked to the Day field (#754)', async () => {
    show();
    await screen.findByRole('textbox', { name: 'Weight (kg)' });
    const day = screen.getByLabelText('Day');
    fireEvent.change(day, { target: { value: '2099-01-01' } });
    const message = await screen.findByText("The date can't be in the future");
    expect(day.getAttribute('aria-describedby')?.split(' ')).toContain(message.id);
    expect(day.getAttribute('aria-invalid')).toBe('true');
    fireEvent.change(day, { target: { value: '2026-12-01' } });
    await waitFor(() => expect(screen.queryByText("The date can't be in the future")).toBeNull());
  });
});
