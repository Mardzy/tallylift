import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import exercises from '../../../exercises.json';
import { createFsStore } from '../../../lib/store/fs-store';
import { memoryFs } from '../../../lib/store/memory-fs';
import type { ExerciseNames } from '../../../lib/types';
import { sampleFiles } from '../../data/sample';
import { stubMatchMedia } from '../../ui/ListDetail/stubMatchMedia';
import { LibraryContainer } from './LibraryContainer';

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

function renderScreen(id: string | null = null) {
  const store = createFsStore(memoryFs({ ...sampleFiles }), exercises as ExerciseNames);
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  render(
    <QueryClientProvider client={client}>
      <LibraryContainer store={store} back="#/more" id={id} />
    </QueryClientProvider>,
  );
}

describe('LibraryScreen', () => {
  it('is titled Exercises with Back, an add link and a search box', async () => {
    renderScreen();
    expect(screen.getByRole('heading', { level: 1, name: 'Exercises' })).toBeTruthy();
    expect(screen.getByRole('link', { name: 'Back' }).getAttribute('data-href')).toBe('#/more');
    expect(screen.getByRole('link', { name: 'Add exercise' }).getAttribute('data-href')).toBe('#/exercises/new');
    expect(screen.getByRole('searchbox', { name: 'Search exercises' })).toBeTruthy();
    await waitFor(() => expect(screen.getByRole('status').textContent).toMatch(/^\d+ of \d+ exercises$/));
  });

  it('shows Clear search and filters when nothing matches, and the list again after it', async () => {
    renderScreen();
    await waitFor(() => expect(screen.getAllByRole('link', { name: /Chest Fly/ }).length).toBeGreaterThan(0));
    fireEvent.change(screen.getByRole('searchbox', { name: 'Search exercises' }), { target: { value: 'zzzz' } });
    expect(screen.getByText('No exercises match')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Clear search and filters' }));
    expect(screen.queryByText('No exercises match')).toBeNull();
  });

  it('under 1024 px a picked exercise takes the screen, with Back to the list', async () => {
    stubMatchMedia(360);
    renderScreen('Cable Curl');
    expect(await screen.findByRole('heading', { level: 1, name: 'Cable Curl' })).toBeTruthy();
    expect(screen.queryByRole('searchbox', { name: 'Search exercises' })).toBeNull();
  });

  it('from 1024 px the list and the exercise sit side by side, with no Back', async () => {
    stubMatchMedia(1280);
    renderScreen('Cable Curl');
    expect(await screen.findByRole('heading', { level: 2, name: 'Cable Curl' })).toBeTruthy();
    expect(screen.getByRole('heading', { level: 1, name: 'Exercises' })).toBeTruthy();
    expect(screen.getByRole('searchbox', { name: 'Search exercises' })).toBeTruthy();
    expect(screen.queryByRole('link', { name: 'Back' })).toBeNull();
    expect(screen.getByRole('region', { name: 'Cable Curl' })).toBeTruthy();
    await waitFor(() =>
      expect(
        screen.getAllByRole('link', { name: /^Cable Curl/ }).some(l => l.getAttribute('aria-current') === 'page'),
      ).toBe(true),
    );
  });

  it('from 1024 px an unknown exercise has no second link to the list', async () => {
    stubMatchMedia(1280);
    renderScreen('Nope');
    expect(await screen.findByText('No such exercise')).toBeTruthy();
    expect(screen.queryByRole('link', { name: 'All exercises' })).toBeNull();
  });

  it('from 1024 px with nothing picked, asks to pick an exercise', () => {
    stubMatchMedia(1280);
    renderScreen();
    expect(screen.getByText('Pick an exercise to see it here.')).toBeTruthy();
  });
});
