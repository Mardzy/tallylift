import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import exercises from '../../../../exercises.json';
import { parseProgram } from '../../../../lib/program';
import { createFsStore, type WritableStore } from '../../../../lib/store/fs-store';
import { memoryFs } from '../../../../lib/store/memory-fs';
import type { ExerciseNames } from '../../../../lib/types';
import { setSettings } from '../../../shared/settings';
import { stubNoAnimation } from '../../../ui/noAnimation';
import { splitsFiles, withClient } from '../splitsTestKit';
import { SlotFormScreen } from './SlotFormScreen';

vi.mock('../../../toast', () => ({ showToast: vi.fn() }));
beforeAll(stubNoAnimation);

let store: WritableStore;
beforeEach(() => {
  store = createFsStore(memoryFs(splitsFiles()), exercises as ExerciseNames);
  setSettings({ leftHanded: false });
  location.hash = '#/splits/Pull%20A/slot/new-0';
});
afterEach(cleanup);

const show = (slot: string) =>
  render(<SlotFormScreen store={store} session="Pull A" slot={slot} />, { wrapper: withClient });
const slots = async () => parseProgram((await store.readProgramMd('paul')) ?? '').sessions[0]!.sections[0]!.slots;

describe('SlotFormScreen', () => {
  it('is titled Add exercise, with Back and Cancel going to the session', async () => {
    show('new-0');
    expect(screen.getByRole('heading', { level: 1, name: 'Add exercise' })).toBeTruthy();
    expect(screen.getByRole('link', { name: 'Back' }).getAttribute('data-href')).toBe('#/splits/Pull%20A');
    expect((await screen.findByRole('link', { name: 'Cancel' })).getAttribute('href')).toBe('#/splits/Pull%20A');
  });

  it('fills the form with the slot it edits', async () => {
    show('0-0');
    expect(screen.getByRole('heading', { level: 1, name: 'Edit exercise' })).toBeTruthy();
    expect(((await screen.findByRole('textbox', { name: 'Sets x reps' })) as HTMLInputElement).value).toBe('2 x 8-10');
    expect(((await screen.findByRole('textbox', { name: /Notes/ })) as HTMLTextAreaElement).value).toBe('per side');
  });

  it('offers no superset switch for the last exercise', async () => {
    show('0-0');
    await screen.findByRole('textbox', { name: 'Sets x reps' });
    expect(screen.queryByRole('switch', { name: 'Superset with next' })).toBeNull();
  });

  it('joins an exercise with the next one, and splits them again (#971)', async () => {
    show('new-0');
    fireEvent.change(await screen.findByRole('textbox', { name: 'Sets x reps' }), { target: { value: '3 x 12' } });
    fireEvent.click(screen.getByRole('button', { name: 'Add exercise' }));
    await waitFor(async () => expect(await slots()).toHaveLength(2));
    cleanup();
    const flip = async (notes: string[]) => {
      show('0-0');
      fireEvent.click(await screen.findByRole('switch', { name: 'Superset with next' }));
      fireEvent.click(screen.getByRole('button', { name: 'Save changes' }));
      await waitFor(async () => expect((await slots()).map(s => s.notes)).toEqual(notes));
      cleanup();
    };
    await flip(['superset A; per side', 'superset A']);
    // The tag is not in the Notes field, so retyping or clearing the note keeps the superset on either exercise.
    const retype = async (at: string, typed: string, notes: string[]) => {
      show(at);
      const box = (await screen.findByRole('textbox', { name: /Notes/ })) as HTMLTextAreaElement;
      await waitFor(() => expect(box.value).not.toContain('superset'));
      fireEvent.change(box, { target: { value: typed } });
      fireEvent.click(screen.getByRole('button', { name: 'Save changes' }));
      await waitFor(async () => expect((await slots()).map(s => s.notes)).toEqual(notes));
      cleanup();
    };
    await retype('0-0', 'slow eccentrics', ['superset A; slow eccentrics', 'superset A']);
    await retype('0-1', 'left first', ['superset A; slow eccentrics', 'superset A; left first']);
    await retype('0-1', '', ['superset A; slow eccentrics', 'superset A']);
    await retype('0-0', 'per side', ['superset A; per side', 'superset A']);
    await flip(['per side', '']);
  });

  it('needs sets before it adds', async () => {
    show('new-0');
    fireEvent.click(await screen.findByRole('button', { name: 'Add exercise' }));
    expect(await screen.findByText('Sets x reps is required, e.g. 3 x 6–10')).toBeTruthy();
    expect(await slots()).toHaveLength(1);
  });

  it('adds an exercise at the end and opens the session', async () => {
    show('new-0');
    fireEvent.change(await screen.findByRole('textbox', { name: 'Sets x reps' }), { target: { value: '3 x 12' } });
    fireEvent.change(screen.getByRole('textbox', { name: /Notes/ }), { target: { value: 'slow negatives' } });
    fireEvent.click(screen.getByRole('button', { name: 'Add exercise' }));
    await waitFor(async () => expect(await slots()).toHaveLength(2));
    const added = (await slots())[1]!;
    expect([added.sets, added.notes]).toEqual(['3 x 12', 'slow negatives']);
    await waitFor(() => expect(location.hash).toBe('#/splits/Pull%20A'));
  });

  it('saves an edit in place', async () => {
    show('0-0');
    fireEvent.change(await screen.findByRole('textbox', { name: 'Sets x reps' }), { target: { value: '4 x 10' } });
    fireEvent.click(screen.getByRole('button', { name: 'Save changes' }));
    await waitFor(async () => expect((await slots())[0]?.sets).toBe('4 x 10'));
    expect(await slots()).toHaveLength(1);
  });

  it('says so when there is no such slot', async () => {
    show('0-9');
    expect(await screen.findByRole('heading', { name: 'No such exercise slot.' })).toBeTruthy();
    expect(screen.getByRole('link', { name: 'Back to the session' }).getAttribute('href')).toBe('#/splits/Pull%20A');
  });
});
