import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { parseProgram } from '../../../lib/program';
import exercises from '../../../exercises.json';
import { createFsStore, type WritableStore } from '../../../lib/store/fs-store';
import { memoryFs } from '../../../lib/store/memory-fs';
import type { ExerciseNames } from '../../../lib/types';
import { setSettings } from '../../shared/settings';
import { stubNoAnimation } from '../../ui/noAnimation';
import { splitsFiles, withClient } from './splitsTestKit';
import { SplitsContainer } from './SplitsContainer';

vi.mock('../../toast', () => ({ showToast: vi.fn() }));
beforeAll(stubNoAnimation);

let store: WritableStore;
beforeEach(() => {
  store = createFsStore(memoryFs(splitsFiles()), exercises as ExerciseNames);
  setSettings({ leftHanded: false });
});
afterEach(cleanup);

function show(back: string | null = '#/more') {
  return render(<SplitsContainer store={store} back={back} />, { wrapper: withClient });
}
const status = async () => parseProgram((await store.readProgramMd('paul')) ?? '').status;

describe('SplitsScreen', () => {
  it('is titled Splits, with Add session and a Back to More', async () => {
    show();
    expect(screen.getByRole('heading', { level: 1, name: 'Splits' })).toBeTruthy();
    expect(screen.getByRole('link', { name: 'Add session' }).getAttribute('data-href')).toBe('#/splits/new');
    expect(screen.getByRole('link', { name: 'Back' }).getAttribute('data-href')).toBe('#/more');
    await screen.findByRole('region', { name: 'Split' });
  });

  it('shows the split, its rotation and a link to edit it', async () => {
    show();
    const region = await screen.findByRole('region', { name: 'Split' });
    expect(within(region).getByText('Two days')).toBeTruthy();
    expect(within(region).getByText('Pull then push.')).toBeTruthy();
    expect(within(region).getByText('Pull A → Push A')).toBeTruthy();
    expect(within(region).getByRole('link', { name: 'Edit split' }).getAttribute('href')).toBe('#/splits/~edit');
  });

  it('lists each session as a link with its exercises and count', async () => {
    show();
    const link = await screen.findByRole('link', { name: /^Pull A/ });
    expect(link.getAttribute('href')).toBe('#/splits/Pull%20A');
    expect(link.textContent).toContain('Cable Curl');
    expect(link.textContent).toContain('1 exercise');
  });

  it('offers the builder and the popular splits', async () => {
    show();
    expect((await screen.findByRole('link', { name: /^Build my split/ })).getAttribute('href')).toBe('#/build');
    expect(screen.getByRole('link', { name: 'View popular workout splits' }).getAttribute('href')).toBe(
      '#/splits/~popular',
    );
  });

  it('says nothing about a current split when there is none (#933)', async () => {
    store = createFsStore(memoryFs({ ...splitsFiles(), 'athletes/paul/program.md': '' }), exercises as ExerciseNames);
    show();
    await screen.findByRole('link', { name: 'Build my split' });
    expect(screen.queryByText(/current split/)).toBeNull();
  });

  it('reads Pause this split before End this split, as drawn', async () => {
    show();
    await screen.findByRole('button', { name: 'Pause this split' });
    const names = screen.getAllByRole('button').map(b => b.textContent);
    expect(names.indexOf('Pause this split')).toBeGreaterThanOrEqual(0);
    expect(names.indexOf('Pause this split')).toBeLessThan(names.indexOf('End this split'));
  });

  it('pauses after a question, then offers Resume', async () => {
    show();
    fireEvent.click(await screen.findByRole('button', { name: 'Pause this split' }));
    const dialog = await screen.findByRole('dialog', { name: 'Pause this split?' });
    fireEvent.click(within(dialog).getByRole('button', { name: 'Pause split' }));
    await waitFor(async () => expect(await status()).toBe('paused'));
    expect(await screen.findByRole('button', { name: 'Resume this split' })).toBeTruthy();
    expect(screen.getByText('Two days (paused)')).toBeTruthy();
    expect(screen.getByText('No active split')).toBeTruthy();
  });

  it('leaves the split alone when the question is cancelled', async () => {
    show();
    fireEvent.click(await screen.findByRole('button', { name: 'End this split' }));
    const dialog = await screen.findByRole('dialog', { name: 'End this split?' });
    fireEvent.click(within(dialog).getByRole('button', { name: 'Cancel' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    expect(await status()).toBe('active');
  });

  it('keeps a saved split, which can be used after a question', async () => {
    show();
    const card = await screen.findByRole('article', { name: 'Saved split Old split' });
    expect(card.textContent).toContain('Paused · 1 session');
    fireEvent.click(within(card).getByRole('button', { name: 'Use Old split' }));
    const dialog = await screen.findByRole('dialog', { name: 'Use this split?' });
    fireEvent.click(within(dialog).getByRole('button', { name: 'Use this split' }));
    await waitFor(async () =>
      expect((await store.listSplits('paul')).map(s => parseProgram(s.text).title)).toEqual(['Two days']),
    );
  });

  it('asks before deleting a saved split', async () => {
    show();
    const card = await screen.findByRole('article', { name: 'Saved split Old split' });
    fireEvent.click(within(card).getByRole('button', { name: 'Delete Old split' }));
    const dialog = await screen.findByRole('dialog', { name: 'Delete this saved split?' });
    fireEvent.click(within(dialog).getByRole('button', { name: 'Delete' }));
    await waitFor(async () => expect(await store.listSplits('paul')).toHaveLength(0));
  });

  it('asks for a first session when there are none', async () => {
    await store.updateProgram('paul', () => '# Program: Empty\n\n## Meta\n- rotation: \n\n## Sessions\n');
    show();
    expect(await screen.findByRole('heading', { name: 'No sessions yet' })).toBeTruthy();
    expect(screen.getByRole('link', { name: 'Add your first session' }).getAttribute('href')).toBe('#/splits/new');
    expect(screen.getAllByRole('link', { name: 'Add session' })).toHaveLength(1);
  });

  it('says so when the data cannot be read', async () => {
    store.readProgramMd = () => Promise.reject(new Error('disk gone'));
    show();
    expect((await screen.findByRole('alert')).textContent).toContain('disk gone');
  });
});
