import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import exercises from '../../../exercises.json';
import { createFsStore, type WritableStore } from '../../../lib/store/fs-store';
import { memoryFs } from '../../../lib/store/memory-fs';
import type { ExerciseNames } from '../../../lib/types';
import { setSettings } from '../../shared/settings';
import { stubMatchMedia } from '../../ui/ListDetail/stubMatchMedia';
import { stubNoAnimation } from '../../ui/noAnimation';
import { SplitsPage } from './SplitsPage';
import { splitsFiles, withClient } from './splitsTestKit';

vi.mock('../../toast', () => ({ showToast: vi.fn() }));
beforeAll(stubNoAnimation);

let store: WritableStore;
beforeEach(() => {
  store = createFsStore(memoryFs(splitsFiles()), exercises as ExerciseNames);
  setSettings({ leftHanded: false });
});
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

const show = (session: string | null) =>
  render(<SplitsPage store={store} back="#/more" session={session} />, { wrapper: withClient });

describe('SplitsPage', () => {
  it('at 360 px shows the list alone at #/splits', async () => {
    stubMatchMedia(360);
    show(null);
    expect(await screen.findByRole('heading', { level: 1, name: 'Splits' })).toBeTruthy();
    expect(screen.queryByText('Pick a session to see its exercises.')).toBeNull();
  });

  it('at 360 px shows the session alone, with Back to Splits', async () => {
    stubMatchMedia(360);
    show('Pull A');
    expect(await screen.findByRole('heading', { level: 1, name: 'Pull A' })).toBeTruthy();
    expect(screen.queryByRole('heading', { name: 'Splits' })).toBeNull();
    expect(screen.getByRole('link', { name: 'Back' }).getAttribute('data-href')).toBe('#/splits');
  });

  it('at 1280 px shows the sessions and the picked session side by side, in one main, with no Back on the session', async () => {
    stubMatchMedia(1280);
    show('Pull A');
    expect(await screen.findByRole('heading', { level: 2, name: 'Pull A' })).toBeTruthy();
    expect(screen.getByRole('heading', { level: 1, name: 'Splits' })).toBeTruthy();
    expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1); // one h1 per page
    // One title bar across both panes, not one inside the list (#929).
    const title = screen.getByRole('heading', { level: 1, name: 'Splits' });
    expect(title.closest('header')!.parentElement!.tagName).toBe('MAIN');
    expect(screen.getAllByRole('main')).toHaveLength(1);
    expect(screen.getAllByRole('link', { name: 'Back' })).toHaveLength(1); // the list's Back to More
    expect(screen.getByRole('link', { name: 'Back' }).getAttribute('data-href')).toBe('#/more');
  });

  it('at 1280 px asks for a session when none is picked', async () => {
    stubMatchMedia(1280);
    show(null);
    expect(await screen.findByText('Pick a session to see its exercises.')).toBeTruthy();
    expect(screen.getAllByRole('main')).toHaveLength(1);
  });
});
