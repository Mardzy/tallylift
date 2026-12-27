import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { parseProgram } from '../../../lib/program';
import exercises from '../../../exercises.json';
import { createFsStore, type WritableStore } from '../../../lib/store/fs-store';
import { memoryFs } from '../../../lib/store/memory-fs';
import type { ExerciseNames } from '../../../lib/types';
import { setSettings } from '../../shared/settings';
import { stubNoAnimation } from '../../ui/noAnimation';
import { EditSplitScreen } from './EditSplitScreen';
import { splitsFiles, withClient } from './splitsTestKit';

vi.mock('../../toast', () => ({ showToast: vi.fn() }));
beforeAll(stubNoAnimation);

let store: WritableStore;
beforeEach(() => {
  store = createFsStore(memoryFs(splitsFiles()), exercises as ExerciseNames);
  setSettings({ leftHanded: false });
  location.hash = '#/splits/~edit';
});
afterEach(cleanup);

const show = () => render(<EditSplitScreen store={store} />, { wrapper: withClient });
const saved = async () => parseProgram((await store.readProgramMd('paul')) ?? '');
const nameField = () => screen.findByRole('textbox', { name: 'Name' });

describe('EditSplitScreen', () => {
  it('is titled Edit split, with Back and Cancel going up to Splits', async () => {
    show();
    expect(screen.getByRole('heading', { level: 1, name: 'Edit split' })).toBeTruthy();
    expect(screen.getByRole('link', { name: 'Back' }).getAttribute('data-href')).toBe('#/splits');
    expect((await screen.findByRole('link', { name: 'Cancel' })).getAttribute('href')).toBe('#/splits');
  });

  it('fills the form with the split', async () => {
    show();
    expect(((await nameField()) as HTMLInputElement).value).toBe('Two days');
    await waitFor(() =>
      expect((screen.getByRole('textbox', { name: /Description/ }) as HTMLTextAreaElement).value).toBe(
        'Pull then push.',
      ),
    );
    expect(screen.getAllByText('Pull A').length).toBeGreaterThan(0);
  });

  it('needs a name', async () => {
    show();
    fireEvent.change(await nameField(), { target: { value: '' } });
    fireEvent.click(screen.getByRole('button', { name: 'Save split' }));
    expect(await screen.findByText('Name is required')).toBeTruthy();
    expect((await saved()).title).toBe('Two days');
  });

  it('saves a new name, description and rotation, and goes back to Splits', async () => {
    show();
    fireEvent.change(await nameField(), { target: { value: "Sam's two-day split" } });
    fireEvent.change(screen.getByRole('textbox', { name: /Description/ }), { target: { value: 'Push then pull.' } });
    fireEvent.change(screen.getByRole('combobox', { name: 'Add a session to the rotation' }), {
      target: { value: 'Push A' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Save split' }));
    await waitFor(async () => expect((await saved()).title).toBe("Sam's two-day split"));
    const program = await saved();
    expect(program.description).toBe('Push then pull.');
    expect(program.rotation).toEqual(['Pull A', 'Push A', 'Push A']);
    await waitFor(() => expect(location.hash).toBe('#/splits'));
  });

  it('puts the sessions in a new order', async () => {
    show();
    const order = await screen.findByRole('button', { name: 'Move Push A up in the split' });
    fireEvent.click(order);
    fireEvent.click(screen.getByRole('button', { name: 'Save split' }));
    await waitFor(async () => expect((await saved()).sessions.map(s => s.name)).toEqual(['Push A', 'Pull A']));
  });

  it('keeps focus on a moved session when the pressed arrow goes disabled (#928)', async () => {
    show();
    const up = await screen.findByRole('button', { name: 'Move Push A up in the split' });
    up.focus();
    fireEvent.click(up);
    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Move Push A down in the split' }));
    fireEvent.click(screen.getByRole('button', { name: 'Move Push A down in the split' }));
    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Move Push A up in the split' }));
  });

  it('says so when the data cannot be read', async () => {
    store.readProgramMd = () => Promise.reject(new Error('disk gone'));
    show();
    expect((await screen.findByRole('alert')).textContent).toContain('disk gone');
  });
});
