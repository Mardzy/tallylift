import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { clearDraft, loadDraft } from '../../../shared/onboarding';
import { setSettings } from '../../../shared/settings';
import { stubNoAnimation } from '../../../ui/noAnimation';
import exercises from '../../../../exercises.json';
import type { ExerciseNames } from '../../../../lib/types';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { createFsStore } from '../../../../lib/store/fs-store';
import { memoryFs } from '../../../../lib/store/memory-fs';
import { layersAre } from '../../../ui/useBackToClose/layers';
import { Builder } from './Builder';

const library = exercises as ExerciseNames;
const store = createFsStore(memoryFs({ '.coach.json': JSON.stringify({ default_athlete: 'paul' }) }), library);
const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
const show = () =>
  render(
    <QueryClientProvider client={client}>
      <Builder store={store} library={library} />
    </QueryClientProvider>,
  );

beforeAll(stubNoAnimation);
beforeEach(() => {
  clearDraft();
  window.scrollTo = vi.fn();
  location.hash = '#/build';
  setSettings({ leftHanded: false });
});
afterEach(() => {
  cleanup();
  clearDraft();
});

const choose = (name: RegExp) => fireEvent.click(screen.getByRole('radio', { name }));

describe('Builder', () => {
  it('draws Back to Splits inside the page when its route has a parent', () => {
    render(
      <QueryClientProvider client={client}>
        <Builder store={store} library={library} parent="#/splits" />
      </QueryClientProvider>,
    );
    const up = screen.getByRole('link', { name: 'Back to Splits' });
    expect(up.getAttribute('data-href')).toBe('#/splits');
    expect(up.closest('main')).not.toBeNull();
  });

  it('first step: asks how you want to train, with no Back, and goes on when you choose', () => {
    show();
    expect(screen.getByRole('heading', { level: 1, name: 'Build my split' })).toBeTruthy();
    expect(screen.getByText('Step 1 of 4')).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Back' })).toBeNull();
    expect(screen.getByRole('link', { name: 'View popular workout splits' }).getAttribute('href')).toBe(
      '#/splits/~popular',
    );
    choose(/not sure yet/);
    expect(screen.getByText('Step 2 of 3')).toBeTruthy();
  });

  it('sessions: a repeated name shows an error and holds Next (#759)', () => {
    show();
    choose(/Build my own/);
    fireEvent.change(screen.getByLabelText('Session 1 name'), { target: { value: 'Push' } });
    fireEvent.change(screen.getByLabelText('Session 2 name'), { target: { value: 'push' } });
    expect(screen.getByText('A session with this name already exists')).toBeTruthy();
    expect((screen.getByRole('button', { name: 'Next' }) as HTMLButtonElement).disabled).toBe(true);
    fireEvent.change(screen.getByLabelText('Session 2 name'), { target: { value: 'Pull' } });
    expect(screen.queryByText('A session with this name already exists')).toBeNull();
    expect((screen.getByRole('button', { name: 'Next' }) as HTMLButtonElement).disabled).toBe(false);
  });

  it('sessions: the count and the names change the saved draft, and Back returns', () => {
    show();
    choose(/Build my own/);
    expect(screen.getByText('Step 2 of 4')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'More sessions' }));
    expect(screen.getByLabelText('Session 4 name')).toBeTruthy();
    fireEvent.change(screen.getByLabelText('Session 1 name'), { target: { value: 'Push' } });
    expect(loadDraft()?.customNames).toEqual(['Push', 'Session 2', 'Session 3', 'Session 4']);
    fireEvent.click(screen.getByRole('button', { name: 'Fewer sessions' }));
    expect(screen.queryByLabelText('Session 4 name')).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Back' }));
    expect(screen.getByText('Step 1 of 4')).toBeTruthy();
  });

  it("Android's Back goes one step back at a time, and leaves the builder only from the first step", async () => {
    show();
    choose(/Build my own/);
    fireEvent.click(screen.getByRole('button', { name: 'Next' }));
    expect(screen.getByText('Step 3 of 4')).toBeTruthy();
    await act(async () => history.back());
    await waitFor(() => expect(screen.getByText('Step 2 of 4')).toBeTruthy());
    await layersAre(1);
    await act(async () => history.back());
    await waitFor(() => expect(screen.getByText('Step 1 of 4')).toBeTruthy());
    await layersAre(0);
  });

  it('Save and exit keeps the draft', () => {
    show();
    choose(/Build my own/);
    const exit = screen.getByRole('link', { name: 'Save and exit' });
    expect(exit.getAttribute('href')).toBe('#/today');
    expect(loadDraft()).toMatchObject({ from: 'own', step: 'sessions' });
  });

  it('Discard draft asks first, and Cancel keeps it', async () => {
    show();
    choose(/Build my own/);
    fireEvent.click(screen.getByRole('button', { name: 'Discard draft' }));
    expect(await screen.findByText('Discard this draft?')).toBeTruthy();
    expect(loadDraft()).not.toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(loadDraft()).not.toBeNull();
  });

  it('Discard throws the draft away and leaves', async () => {
    show();
    choose(/Build my own/);
    fireEvent.click(screen.getByRole('button', { name: 'Discard draft' }));
    fireEvent.click(await screen.findByRole('button', { name: 'Discard' }));
    expect(loadDraft()).toBeNull();
    expect(location.hash).toBe('#/today');
  });

  describe('edit step', () => {
    const ownSplit = () => {
      show();
      choose(/Build my own/);
      fireEvent.click(screen.getByRole('button', { name: 'Next' }));
    };

    it('full body opens the edit step with the split, its sessions and the rotation', () => {
      show();
      choose(/not sure yet/);
      expect(screen.getByText('Step 2 of 3')).toBeTruthy();
      expect((screen.getByLabelText('Split name') as HTMLInputElement).value).toBe('Full body');
      expect(screen.getByText('Starting weights are placeholders.')).toBeTruthy();
      expect(screen.getByRole('region', { name: 'Session 1' })).toBeTruthy();
      expect(screen.getByRole('heading', { name: 'Rotation' })).toBeTruthy();
      expect(screen.getAllByText(/^Starts at about |^Bodyweight$/).length).toBeGreaterThan(0);
    });

    it('your own split opens it with the names from the step before, and no exercises yet', () => {
      show();
      choose(/Build my own/);
      fireEvent.change(screen.getByLabelText('Session 1 name'), { target: { value: 'Push' } });
      fireEvent.click(screen.getByRole('button', { name: 'Next' }));
      expect(screen.getByText('Step 3 of 4')).toBeTruthy();
      expect(within(screen.getByRole('region', { name: 'Session 1' })).getByDisplayValue('Push')).toBeTruthy();
      expect(screen.getAllByText('Push has no exercises yet').length).toBeGreaterThan(0);
      expect((screen.getByRole('button', { name: 'Next' }) as HTMLButtonElement).disabled).toBe(true);
      expect(screen.getByText('Fix the problems above to go on.')).toBeTruthy();
    });

    it('adds and duplicates a session, and the rotation gets the new names', () => {
      ownSplit();
      fireEvent.click(screen.getByRole('button', { name: 'Add session' }));
      expect(screen.getByRole('region', { name: 'Session 4' })).toBeTruthy();
      fireEvent.click(
        within(screen.getByRole('region', { name: 'Session 1' })).getByRole('button', { name: /^Duplicate session / }),
      );
      expect(screen.getByRole('region', { name: 'Session 5' })).toBeTruthy();
      expect(loadDraft()?.plan?.sessions.map(s => s.name)).toEqual([
        'Session 1',
        'Session 1 copy',
        'Session 2',
        'Session 3',
        'New session',
      ]);
      expect(loadDraft()?.plan?.rotation).toContain('Session 1 copy');
    });

    it('renaming a session renames it in the rotation', () => {
      ownSplit();
      const first = within(screen.getByRole('region', { name: 'Session 1' }));
      fireEvent.change(first.getByLabelText('Session name'), { target: { value: 'Upper' } });
      expect(loadDraft()?.plan?.rotation[0]).toBe('Upper');
    });

    it('Remove session asks first; Cancel keeps it, Remove takes it out', async () => {
      ownSplit();
      const first = within(screen.getByRole('region', { name: 'Session 1' }));
      fireEvent.click(first.getByRole('button', { name: /^Remove session / }));
      expect(await screen.findByText('Remove Session 1?')).toBeTruthy();
      fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));
      expect(loadDraft()?.plan?.sessions).toHaveLength(3);
      fireEvent.click(first.getByRole('button', { name: /^Remove session / }));
      fireEvent.click(await screen.findByRole('button', { name: 'Remove' }));
      expect(loadDraft()?.plan?.sessions.map(s => s.name)).toEqual(['Session 2', 'Session 3']);
    });

    it('two sessions with one name show the problem and block Next', () => {
      ownSplit();
      const second = within(screen.getByRole('region', { name: 'Session 2' }));
      fireEvent.change(second.getByLabelText('Session name'), { target: { value: 'Session 1' } });
      expect(screen.getAllByText('Two sessions are called "Session 1"').length).toBeGreaterThan(0);
      expect((screen.getByRole('button', { name: 'Next' }) as HTMLButtonElement).disabled).toBe(true);
    });
  });

  describe('check step', () => {
    const toCheck = () => {
      show();
      choose(/not sure yet/);
      fireEvent.click(screen.getByRole('button', { name: 'Next' }));
    };

    it('shows the sets per muscle group and a note for the groups with none', () => {
      toCheck();
      expect(screen.getByText('Step 3 of 3')).toBeTruthy();
      expect(within(screen.getByRole('region', { name: 'Sets per round' })).getByText(/^chest: \d+$/)).toBeTruthy();
      const notes = screen.getByRole('region', { name: 'Notes' });
      expect(within(notes).getByText('You can change any of this later in Splits.')).toBeTruthy();
      expect(within(notes).queryByText(/kept in Saved splits/)).toBeNull();
      expect(screen.queryByRole('button', { name: 'Next' })).toBeNull();
    });

    it('Back returns to the edit step', () => {
      toCheck();
      fireEvent.click(screen.getByRole('button', { name: 'Back' }));
      expect(screen.getByText('Step 2 of 3')).toBeTruthy();
    });

    it('Start this split writes the split, clears the draft and goes to Train', async () => {
      toCheck();
      const start = () => screen.getByRole('button', { name: 'Start this split' }) as HTMLButtonElement;
      await waitFor(() => expect(start().disabled).toBe(false));
      fireEvent.click(start());
      await waitFor(() => expect(location.hash).toBe('#/today'));
      expect(loadDraft()).toBeNull();
      expect(await store.readProgramMd('paul')).toContain('Full body');
    });
  });
});
