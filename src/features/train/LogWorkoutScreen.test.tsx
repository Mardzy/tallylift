import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { createFsStore } from '../../../lib/store/fs-store';
import { memoryFs } from '../../../lib/store/memory-fs';
import type { ExerciseNames } from '../../../lib/types';
import { setSettings } from '../../shared/settings';
import { stubNoAnimation } from '../../ui/noAnimation';
import { LogWorkoutScreen } from './LogWorkoutScreen';

const names: ExerciseNames = { Bench: { name: 'Bench', kit: '', side: '' } };

beforeAll(stubNoAnimation);
beforeEach(() => setSettings({ units: 'metric', leftHanded: false }));
afterEach(cleanup);

function show(back: string | null = '#/today') {
  const store = createFsStore(memoryFs({ '.coach.json': JSON.stringify({ default_athlete: 'paul' }) }), names);
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  render(
    <QueryClientProvider client={client}>
      <LogWorkoutScreen store={store} back={back} />
    </QueryClientProvider>,
  );
}

describe('LogWorkoutScreen', () => {
  it('is titled Log a workout, with Back and Cancel to Train and Start logging', async () => {
    show('#/today');
    expect(screen.getByRole('heading', { level: 1, name: 'Log a workout' })).toBeTruthy();
    expect(screen.getByRole('link', { name: 'Back' }).getAttribute('data-href')).toBe('#/today');
    expect((await screen.findByRole('link', { name: 'Cancel' })).getAttribute('href')).toBe('#/today');
    expect(screen.getByRole('button', { name: 'Start logging' })).toBeTruthy();
  });

  it('adds an exercise as a group with sets, reps, and Up, Down and Remove', async () => {
    show();
    const add = await screen.findByRole('combobox', { name: 'Add an exercise' });
    fireEvent.click(add);
    fireEvent.click(await screen.findByRole('option', { name: 'Bench' }));
    const group = await screen.findByRole('group', { name: 'Exercise 1' });
    expect(group.querySelectorAll('button').length).toBeGreaterThanOrEqual(5);
    expect(screen.getByRole('button', { name: 'Remove exercise 1' })).toBeTruthy();
    expect((screen.getByRole('button', { name: 'Move exercise 1 up' }) as HTMLButtonElement).disabled).toBe(true);
    fireEvent.click(screen.getByRole('button', { name: 'Remove exercise 1' }));
    expect(screen.queryByRole('group', { name: 'Exercise 1' })).toBeNull();
  });
});
