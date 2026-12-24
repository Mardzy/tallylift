import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import exercises from '../../../exercises.json';
import { createFsStore, type WritableStore } from '../../../lib/store/fs-store';
import { memoryFs } from '../../../lib/store/memory-fs';
import type { ExerciseNames } from '../../../lib/types';
import { sampleFiles } from '../../data/sample';
import { setSettings } from '../../shared/settings';
import { stubNoAnimation } from '../../ui/noAnimation';
import { ExerciseDetailContainer } from './ExerciseDetailContainer';

beforeAll(stubNoAnimation);

let store: WritableStore;
beforeEach(() => {
  setSettings({ units: 'metric', leftHanded: false });
  store = createFsStore(memoryFs({ ...sampleFiles }), exercises as ExerciseNames);
});
afterEach(cleanup);

function show(id: string, back: string | null = '#/exercises') {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={client}>
      <ExerciseDetailContainer store={store} id={id} back={back} />
    </QueryClientProvider>,
  );
}

describe('ExerciseDetailScreen', () => {
  it('is titled with the exercise, with Back and Edit', async () => {
    show('Cable Curl');
    expect(await screen.findByRole('heading', { level: 1, name: 'Cable Curl' })).toBeTruthy();
    expect(screen.getByRole('link', { name: 'Back' }).getAttribute('data-href')).toBe('#/exercises');
    expect(screen.getByRole('link', { name: 'Edit exercise' }).getAttribute('data-href')).toBe(
      '#/exercises/Cable%20Curl/edit',
    );
  });

  it('shows details, cues, links, the best set and the progress chart', async () => {
    show('Cable Curl');
    const details = await screen.findByRole('region', { name: 'Details' });
    expect(within(details).getByText('Also called')).toBeTruthy();
    expect(
      within(screen.getByRole('region', { name: 'Instructions and form cues' })).getByText(/No instructions yet/),
    ).toBeTruthy();
    expect(
      within(screen.getByRole('region', { name: 'References and form links' })).getByText(/No links/),
    ).toBeTruthy();
    const history = screen.getByRole('region', { name: 'Your history' });
    expect(within(history).getByText('20 × 9')).toBeTruthy();
    expect(screen.getByRole('img', { name: /Top set weight over time/ })).toBeTruthy();
  });

  it('says there is no history yet for an exercise never logged', async () => {
    show('Leg Press');
    expect(await screen.findByText('Not logged yet.')).toBeTruthy();
    expect(screen.getByText(/Not enough history yet/)).toBeTruthy();
  });

  it('says so for an unknown id, with a way back to the list', async () => {
    show('Nope');
    expect(await screen.findByText('No such exercise')).toBeTruthy();
    expect(screen.getByRole('link', { name: 'All exercises' }).getAttribute('href')).toBe('#/exercises');
  });

  it('keeps Delete off for a built-in exercise and explains why', async () => {
    show('Cable Curl');
    const del = await screen.findByRole('button', { name: 'Delete' });
    expect((del as HTMLButtonElement).disabled).toBe(true);
    expect(screen.getByText('Built-in exercises can be archived but not deleted.')).toBeTruthy();
  });

  it('asks before deleting a custom exercise, and Cancel keeps it', async () => {
    await store.saveExercise('Temp Move', { name: 'Temp Move', kit: '', side: '', custom: true });
    show('Temp Move');
    fireEvent.click(await screen.findByRole('button', { name: 'Delete' }));
    const dialog = await screen.findByRole('dialog', { name: 'Delete Temp Move?' });
    fireEvent.click(within(dialog).getByRole('button', { name: 'Cancel' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    expect((await store.readExerciseNames())['Temp Move']).toBeDefined();
  });

  it('asks before archiving, and Archive confirms it', async () => {
    show('Leg Press');
    fireEvent.click(await screen.findByRole('button', { name: 'Archive' }));
    const dialog = await screen.findByRole('dialog', { name: 'Archive Leg Press?' });
    fireEvent.click(within(dialog).getByRole('button', { name: 'Archive' }));
    expect(await screen.findByRole('button', { name: 'Restore' })).toBeTruthy();
    expect((await store.readExerciseNames())['Leg Press']?.archived).toBe(true);
  });

  it('shows Restore and a note for an archived exercise', async () => {
    await store.saveExercise('Leg Press', { ...(exercises as ExerciseNames)['Leg Press']!, archived: true });
    show('Leg Press');
    expect(await screen.findByRole('button', { name: 'Restore' })).toBeTruthy();
    expect(screen.getByText(/Archived: hidden from pickers/)).toBeTruthy();
  });

  it('mirrors the title bar and the action row when left-handed', async () => {
    const classesOf = async () => {
      const { unmount } = show('Leg Press');
      const archive = await screen.findByRole('button', { name: 'Archive' });
      const result = [screen.getByRole('banner').className, archive.parentElement!.className];
      unmount();
      return result;
    };
    const right = await classesOf();
    setSettings({ leftHanded: true });
    const left = await classesOf();
    expect(left[0]).not.toBe(right[0]);
    expect(left[1]).not.toBe(right[1]);
  });

  it('has no Back when the shell shows none', async () => {
    show('Cable Curl', null);
    await screen.findByRole('heading', { level: 1, name: 'Cable Curl' });
    expect(screen.queryByRole('link', { name: 'Back' })).toBeNull();
  });
});
