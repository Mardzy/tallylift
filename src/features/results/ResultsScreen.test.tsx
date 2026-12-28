import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { cleanup, render, screen, waitFor, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import exercises from '../../../exercises.json';
import { createFsStore } from '../../../lib/store/fs-store';
import { memoryFs } from '../../../lib/store/memory-fs';
import type { ExerciseNames } from '../../../lib/types';
import { sampleFiles } from '../../data/sample';
import { ResultsContainer } from './ResultsContainer';

afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

function renderScreen(files: Record<string, string>, day: string | null = null) {
  const store = createFsStore(memoryFs({ ...files }), exercises as ExerciseNames);
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  render(
    <QueryClientProvider client={client}>
      <ResultsContainer store={store} day={day} back="#/history" renderDay={d => <p>the screen of {d}</p>} />
    </QueryClientProvider>,
  );
}

describe('ResultsScreen', () => {
  it('is titled Results, lists the review, then a month header and its days', async () => {
    renderScreen(sampleFiles);
    expect(screen.getByRole('heading', { level: 1, name: 'Results' })).toBeTruthy();
    await waitFor(() => expect(screen.getByRole('heading', { name: 'Dec. 2026' })).toBeTruthy());
    expect(screen.getByRole('link', { name: /^Week 50, 2026/ }).getAttribute('href')).toBe('#/history/review/2026-W50');
    expect(screen.getByRole('link', { name: /^Personal records/ }).getAttribute('href')).toBe('#/history/records');
    expect(screen.getByRole('link', { name: /^Weekly sets/ }).getAttribute('href')).toBe('#/history/volume');
    expect(screen.getAllByRole('heading', { level: 2 }).map(h => h.textContent)).toEqual([
      'Progress',
      'Weekly reviews',
      'Dec. 2026',
    ]);
  });

  it('shows Not done and Log it now for a planned day, and a plain link for a done one', async () => {
    renderScreen(sampleFiles);
    const log = await screen.findByRole('link', { name: /^Log it now/ });
    expect(log.getAttribute('href')).toBe('#/history/2026-12-11');
    expect(screen.getByText("Dec. 11 '26 · Not done")).toBeTruthy();
    expect(screen.getByText(/^Dec\. 8 '26 · \d+ sets?$/)).toBeTruthy();
    const hrefs = screen.getAllByRole('link').map(l => l.getAttribute('href'));
    expect(hrefs).toContain('#/history/2026-12-08');
  });

  it("calls today's untouched day Planned, not Not done (#756)", async () => {
    vi.useFakeTimers({ toFake: ['Date'], now: new Date(2026, 11, 11, 9) });
    renderScreen(sampleFiles);
    expect(await screen.findByText("Dec. 11 '26 · Planned")).toBeTruthy();
    expect(screen.queryByText(/Not done/)).toBeNull();
  });

  it('shows the empty state with a way to Train when nothing is logged', async () => {
    renderScreen({ '.coach.json': sampleFiles['.coach.json']! });
    const link = await screen.findByRole('link', { name: 'Go to Train' });
    expect(link.getAttribute('href')).toBe('#/today');
    expect(screen.getByText('Nothing logged yet')).toBeTruthy();
  });

  it('shows loading rows first, then the list', async () => {
    renderScreen(sampleFiles);
    expect(screen.getByLabelText('Loading results')).toBeTruthy();
    expect(await screen.findByRole('heading', { name: 'Dec. 2026' })).toBeTruthy();
    expect(screen.queryByLabelText('Loading results')).toBeNull();
  });

  it('shows an error message when the data folder cannot be read', async () => {
    const store = createFsStore(memoryFs({ ...sampleFiles }), exercises as ExerciseNames);
    store.readLogs = () => Promise.reject(new Error('disk gone'));
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    render(
      <QueryClientProvider client={client}>
        <ResultsContainer store={store} day={null} back={null} renderDay={() => null} />
      </QueryClientProvider>,
    );
    expect((await screen.findByText("Couldn't read your data: disk gone")).textContent).toContain('disk gone');
  });

  it.each(['2026-13-45', 'abc', '2026-02-30'])('shows No such day for the address %s', async bad => {
    renderScreen({}, bad);
    expect((await screen.findAllByText('No such day')).length).toBeGreaterThan(0);
    expect(screen.queryByText(`the screen of ${bad}`)).toBeNull();
    expect(screen.queryByText(bad)).toBeNull();
  });

  it('opens a picked day in the detail slot', async () => {
    renderScreen(sampleFiles, '2026-12-08');
    expect(await screen.findByText('the screen of 2026-12-08')).toBeTruthy();
    expect(within(document.body).queryByText('Pick a day to see its sets.')).toBeNull();
  });
});
