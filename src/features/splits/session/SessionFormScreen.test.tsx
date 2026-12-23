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
import { SessionFormScreen } from './SessionFormScreen';

vi.mock('../../../toast', () => ({ showToast: vi.fn() }));
beforeAll(stubNoAnimation);

let store: WritableStore;
beforeEach(() => {
  store = createFsStore(memoryFs(splitsFiles()), exercises as ExerciseNames);
  setSettings({ leftHanded: false });
  location.hash = '#/splits/new';
});
afterEach(cleanup);

const show = (name: string | null) =>
  render(<SessionFormScreen store={store} name={name} onChanged={vi.fn()} />, { wrapper: withClient });
const sessions = async () => parseProgram((await store.readProgramMd('paul')) ?? '').sessions;
const nameField = () => screen.findByRole('textbox', { name: 'Name' });

describe('SessionFormScreen', () => {
  it('is titled Add session, with Back and Cancel going to Splits', async () => {
    show(null);
    expect(screen.getByRole('heading', { level: 1, name: 'Add session' })).toBeTruthy();
    expect(screen.getByRole('link', { name: 'Back' }).getAttribute('href')).toBe('#/splits');
    expect((await screen.findByRole('link', { name: 'Cancel' })).getAttribute('href')).toBe('#/splits');
  });

  it('is titled Edit session, with Back and Cancel going to the session, and fills the form', async () => {
    show('Pull A');
    expect(screen.getByRole('heading', { level: 1, name: 'Edit session' })).toBeTruthy();
    expect(screen.getByRole('link', { name: 'Back' }).getAttribute('href')).toBe('#/splits/Pull%20A');
    expect(((await nameField()) as HTMLInputElement).value).toBe('Pull A');
  });

  it('needs a name, and refuses one a session already has', async () => {
    show(null);
    fireEvent.click(await screen.findByRole('button', { name: 'Add session' }));
    expect(await screen.findByText('Name is required')).toBeTruthy();
    fireEvent.change(await nameField(), { target: { value: 'pull a' } });
    fireEvent.click(screen.getByRole('button', { name: 'Add session' }));
    expect(await screen.findByText('A session with this name already exists')).toBeTruthy();
    expect(await sessions()).toHaveLength(2);
  });

  it('adds a session and opens it', async () => {
    show(null);
    fireEvent.change(await nameField(), { target: { value: 'Legs A' } });
    fireEvent.change(screen.getByRole('textbox', { name: /Description/ }), { target: { value: 'Quads first' } });
    fireEvent.click(screen.getByRole('button', { name: 'Add session' }));
    await waitFor(async () => expect((await sessions()).map(s => s.name)).toEqual(['Pull A', 'Push A', 'Legs A']));
    expect((await sessions())[2]?.description).toBe('Quads first');
    await waitFor(() => expect(location.hash).toBe('#/splits/Legs%20A'));
  });

  it('renames a session and keeps its exercises', async () => {
    show('Pull A');
    fireEvent.change(await nameField(), { target: { value: 'Legs B' } });
    fireEvent.click(screen.getByRole('button', { name: 'Save changes' }));
    await waitFor(async () => expect((await sessions())[0]?.name).toBe('Legs B'));
    expect((await sessions())[0]?.sections[0]?.slots).toHaveLength(1);
  });

  it('says so when there is no such session', async () => {
    show('Legs');
    expect(await screen.findByRole('heading', { name: 'No such session' })).toBeTruthy();
  });
});
