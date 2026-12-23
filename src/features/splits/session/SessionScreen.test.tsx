import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import exercises from '../../../../exercises.json';
import { parseProgram } from '../../../../lib/program';
import { createFsStore, type WritableStore } from '../../../../lib/store/fs-store';
import { memoryFs } from '../../../../lib/store/memory-fs';
import type { ExerciseNames } from '../../../../lib/types';
import { setSettings } from '../../../shared/settings';
import { stubNoAnimation } from '../../../ui/noAnimation';
import { splitsFiles, withClient } from '../splitsTestKit';
import { SessionContainer } from './SessionContainer';

vi.mock('../../../toast', () => ({ showToast: vi.fn() }));
beforeAll(stubNoAnimation);

let store: WritableStore;
beforeEach(() => {
  store = createFsStore(memoryFs(splitsFiles()), exercises as ExerciseNames);
  setSettings({ leftHanded: false });
  location.hash = '#/splits/Pull%20A';
});
afterEach(cleanup);

const show = (name = 'Pull A') =>
  render(<SessionContainer store={store} name={name} onChanged={vi.fn()} />, { wrapper: withClient });
const sessions = async () => parseProgram((await store.readProgramMd('paul')) ?? '').sessions.map(s => s.name);

describe('SessionScreen', () => {
  it('is titled by the session, with Back to Splits and an Add exercise action', async () => {
    show();
    await screen.findByRole('heading', { level: 1, name: 'Pull A' });
    expect(screen.getByRole('link', { name: 'Back' }).getAttribute('href')).toBe('#/splits');
    expect(screen.getByRole('link', { name: 'Add exercise' }).getAttribute('href')).toBe(
      '#/splits/Pull%20A/slot/new-0',
    );
  });

  it('lists the exercises with their sets, RPE and notes, and an edit link for each', async () => {
    show();
    const row = (await screen.findByText('Cable Curl')).closest('li')!;
    expect(row.textContent).toContain('2 x 8-10 · RPE 10 · per side');
    expect(within(row).getByRole('link', { name: 'Edit Cable Curl' }).getAttribute('href')).toBe(
      '#/splits/Pull%20A/slot/0-0',
    );
    expect(within(row).getByRole('button', { name: 'Move Cable Curl up' }).hasAttribute('disabled')).toBe(true);
  });

  it('says so when there is no such session', async () => {
    show('Legs');
    expect(await screen.findByRole('heading', { name: 'No such session' })).toBeTruthy();
    expect((await screen.findByRole('link', { name: 'Back to Splits' })).getAttribute('href')).toBe('#/splits');
  });

  it('removes an exercise at once, leaving the ask for Delete only', async () => {
    show();
    fireEvent.click(await screen.findByRole('button', { name: 'Remove Cable Curl' }));
    await waitFor(() => expect(screen.getByRole('heading', { name: 'No exercises yet' })).toBeTruthy());
    expect(screen.getByRole('link', { name: 'Add your first exercise' }).getAttribute('href')).toBe(
      '#/splits/Pull%20A/slot/new-0',
    );
  });

  it('asks before deleting the session, then deletes it', async () => {
    show();
    fireEvent.click(await screen.findByRole('button', { name: 'Delete' }));
    const dialog = await screen.findByRole('dialog', { name: 'Delete Pull A?' });
    fireEvent.click(within(dialog).getByRole('button', { name: 'Delete' }));
    await waitFor(async () => expect(await sessions()).toEqual(['Push A']));
  });

  it('leaves the session alone when the question is cancelled', async () => {
    show();
    fireEvent.click(await screen.findByRole('button', { name: 'Delete' }));
    const dialog = await screen.findByRole('dialog', { name: 'Delete Pull A?' });
    fireEvent.click(within(dialog).getByRole('button', { name: 'Cancel' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    expect(await sessions()).toEqual(['Pull A', 'Push A']);
  });

  it('links to Edit session', async () => {
    show();
    expect((await screen.findByRole('link', { name: 'Edit session' })).getAttribute('href')).toBe(
      '#/splits/Pull%20A/edit',
    );
  });
});
