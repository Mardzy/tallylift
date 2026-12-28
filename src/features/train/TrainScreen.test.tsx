import { FluentProvider, webLightTheme } from '@fluentui/react-components';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import exercises from '../../../exercises.json';
import { createFsStore, type DataFs, type WritableStore } from '../../../lib/store/fs-store';
import { memoryFs } from '../../../lib/store/memory-fs';
import type { ExerciseNames } from '../../../lib/types';
import { DataProvider, invalidateForPath } from '../../data/hooks';
import { sampleFiles } from '../../data/sample';
import { storeSource } from '../../data/source';
import { useSettingsStore } from '../../shared/settings';
import { stubNoAnimation } from '../../ui/noAnimation';
import { phoneLandscape } from '../../ui/tokens';
import { TrainScreen } from './TrainScreen';
import { useTrainProgressStore } from '../../shared/storage/useTrainProgressStore';

vi.mock('../../toast', () => ({ showToast: vi.fn() }));
stubNoAnimation();

let store: WritableStore;
let client: QueryClient;
beforeEach(() => {
  client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  useSettingsStore.setState({ units: 'metric', leftHanded: false, warmups: false });
  vi.useFakeTimers({ toFake: ['Date'], now: new Date('2026-12-11T18:00:00') });
  // Like the app: every write tells the queries that read the file.
  const fs = memoryFs({ ...sampleFiles });
  const watched: DataFs = {
    ...fs,
    writeText: async (path, text) => {
      await fs.writeText(path, text);
      await invalidateForPath(client, path);
    },
    remove: async path => {
      await fs.remove(path);
      await invalidateForPath(client, path);
    },
  };
  store = createFsStore(watched, exercises as ExerciseNames);
});
afterEach(() => {
  vi.unstubAllGlobals();
  cleanup();
  localStorage.clear();
  useTrainProgressStore.setState({ days: {} });
  vi.useRealTimers();
});

function show() {
  render(
    <FluentProvider theme={webLightTheme}>
      <QueryClientProvider client={client}>
        <DataProvider source={storeSource(store)}>
          <TrainScreen store={store} />
        </DataProvider>
      </QueryClientProvider>
    </FluentProvider>,
  );
}

/** A window of this size, for the min-width and phone landscape queries Train asks. */
function sizeWindow(width: number, height: number) {
  const matches = (query: string) =>
    query === phoneLandscape ? width > height && height <= 500 && width < 1024 : width >= 1024;
  vi.stubGlobal('matchMedia', (query: string) => ({
    matches: matches(query),
    media: query,
    addEventListener: () => undefined,
    removeEventListener: () => undefined,
  }));
}

describe('TrainScreen', () => {
  it('offers no warm-up button until the setting is on', async () => {
    show();
    await screen.findByRole('heading', { name: 'Underhand Lat Pulldown' });
    expect(screen.queryByRole('button', { name: 'Add warm-up' })).toBeNull();
  });

  it('logs a warm-up set apart: shown with W, not counted, then deleted', async () => {
    useSettingsStore.setState({ warmups: true });
    show();
    await screen.findByRole('heading', { name: 'Underhand Lat Pulldown' });
    fireEvent.click(screen.getByRole('button', { name: 'Add warm-up' }));
    fireEvent.change(screen.getByRole('textbox', { name: 'Weight (kg)' }), { target: { value: '30' } });
    fireEvent.change(screen.getByRole('textbox', { name: 'Reps' }), { target: { value: '5' } });
    fireEvent.click(screen.getByRole('button', { name: 'Log warm-up' }));
    const logged = await screen.findByRole('button', { name: '30 × 5 Edit warm-up 1' });
    expect(screen.getByText('W')).toBeTruthy();
    // The working set is still the first one.
    expect(await screen.findByRole('button', { name: 'Log set 1' })).toBeTruthy();
    fireEvent.click(logged);
    await waitFor(() =>
      expect((screen.getByRole('button', { name: 'Delete warm-up' }) as HTMLButtonElement).disabled).toBe(false),
    );
    fireEvent.click(screen.getByRole('button', { name: 'Delete warm-up' }));
    await waitFor(() => expect(screen.queryByText('W')).toBeNull());
  });

  it('makes a superset today, goes to the partner with no rest, and rests after the round (#971)', async () => {
    const program = await store.readProgramMd('sam');
    show();
    await screen.findByRole('heading', { name: 'Underhand Lat Pulldown' });
    fireEvent.click(screen.getByRole('button', { name: 'Superset with next' }));
    const group = await screen.findByRole('list', { name: 'Superset A' });
    expect(group.children).toHaveLength(2);
    // Held for a moment after the write, like a logged set.
    const log = () => screen.getByRole('button', { name: 'Log set 1' }) as HTMLButtonElement;
    await waitFor(() => expect(log().disabled).toBe(false));
    fireEvent.click(log());
    await waitFor(() => expect(screen.queryByRole('heading', { name: 'Underhand Lat Pulldown' })).toBeNull());
    expect(screen.queryByText(/^Rest /)).toBeNull();
    await waitFor(() => expect(log().disabled).toBe(false));
    fireEvent.click(log());
    expect(await screen.findByRole('heading', { name: 'Underhand Lat Pulldown' })).toBeTruthy();
    expect(await screen.findByText(/^Rest /)).toBeTruthy();
    const remove = () => screen.getByRole('button', { name: 'Remove from superset' }) as HTMLButtonElement;
    await waitFor(() => expect(remove().disabled).toBe(false));
    fireEvent.click(remove());
    await waitFor(() => expect(screen.queryByRole('list', { name: 'Superset A' })).toBeNull());
    expect(await store.readProgramMd('sam')).toBe(program);
  });

  it('shows the day, its exercises and the entry prefilled from the target', async () => {
    show();
    expect(await screen.findByRole('heading', { name: 'Underhand Lat Pulldown' })).toBeTruthy();
    expect(screen.getByRole('list', { name: 'Exercises' }).children).toHaveLength(2);
    expect((screen.getByRole('textbox', { name: 'Weight (kg)' }) as HTMLInputElement).value).toBe('62.5');
    expect((screen.getByRole('textbox', { name: 'Reps' }) as HTMLInputElement).value).toBe('8');
    expect(screen.getByText('0/2 done')).toBeTruthy();
  });

  it('swaps an exercise with no sets for another, on this day only (#967)', async () => {
    const program = await store.readProgramMd('sam');
    show();
    fireEvent.click(await screen.findByRole('button', { name: 'Swap exercise' }));
    const box = await screen.findByRole('combobox', { name: 'Exercise' });
    fireEvent.click(box);
    fireEvent.change(box, { target: { value: 'Barbell Back Squat' } });
    fireEvent.click(await screen.findByRole('option', { name: 'Barbell Back Squat' }));
    fireEvent.click(screen.getByRole('button', { name: 'Swap' }));
    expect(await screen.findByRole('heading', { name: 'Barbell Back Squat' })).toBeTruthy();
    expect(screen.queryByText('Underhand Lat Pulldown')).toBeNull();
    const logs = await store.readLogs('sam');
    expect(logs['2026-12-11']!.plan.map(p => p.exercise)[0]).toBe('Barbell Back Squat');
    expect(await store.readProgramMd('sam')).toBe(program);
  });

  it('adds an exercise to the day, and offers no swap once it has a set (#967)', async () => {
    show();
    fireEvent.click(await screen.findByRole('button', { name: 'Log set 1' }));
    await screen.findByRole('button', { name: '62.5 × 8 Edit set 1' });
    expect(screen.queryByRole('button', { name: 'Swap exercise' })).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Add exercise' }));
    const box = await screen.findByRole('combobox', { name: 'Exercise' });
    fireEvent.click(box);
    fireEvent.change(box, { target: { value: 'Barbell Back Squat' } });
    fireEvent.click(await screen.findByRole('option', { name: 'Barbell Back Squat' }));
    fireEvent.click(screen.getByRole('button', { name: 'Add' }));
    expect(await screen.findByRole('heading', { name: 'Barbell Back Squat' })).toBeTruthy();
    expect(screen.getByRole('list', { name: 'Exercises' }).children).toHaveLength(3);
  });

  it('logs a set, writes it to the day, moves to the next set and starts the rest timer', async () => {
    const original = HTMLElement.prototype.scrollIntoView;
    const scrollIntoView = vi.fn();
    HTMLElement.prototype.scrollIntoView = scrollIntoView;
    show();
    fireEvent.click(await screen.findByRole('button', { name: 'Log set 1' }));
    expect(await screen.findByRole('button', { name: '62.5 × 8 Edit set 1' })).toBeTruthy();
    await waitFor(() => expect(screen.getByRole('button', { name: 'Log set 2' })).toBeTruthy());
    expect(screen.getByText('Rest 0:00')).toBeTruthy();
    // #766: the next set's Log button is brought into view instead of left below the rest timer.
    expect(scrollIntoView).toHaveBeenCalledWith({ block: 'nearest' });
    HTMLElement.prototype.scrollIntoView = original;
    const files = await store.readLogs('sam');
    expect(JSON.stringify(files)).toContain('Underhand Lat Pulldown');
  });

  it('logs on Enter in Reps and moves focus to the next Log set button (#768)', async () => {
    show();
    const reps = await screen.findByRole('textbox', { name: 'Reps' });
    reps.focus();
    fireEvent.keyDown(reps, { key: 'Enter' });
    expect(await screen.findByRole('button', { name: '62.5 × 8 Edit set 1' })).toBeTruthy();
    await waitFor(() => expect(screen.getByRole('button', { name: 'Log set 2' })).toBeTruthy());
    await waitFor(() => expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Log set 2' })));
  });

  it('does not log on Enter that confirms an IME candidate (#768)', async () => {
    show();
    const reps = await screen.findByRole('textbox', { name: 'Reps' });
    fireEvent.keyDown(reps, { key: 'Enter', isComposing: true });
    await Promise.resolve();
    expect(screen.queryByRole('button', { name: '62.5 × 8 Edit set 1' })).toBeNull();
    expect(screen.getByRole('button', { name: 'Log set 1' })).toBeTruthy();
  });

  it('names the entry inputs themselves, and opens Details from a button with the plain exercise name', async () => {
    show();
    const weight = (await screen.findByRole('textbox', { name: 'Weight (kg)' })) as HTMLInputElement;
    expect(weight.getAttribute('aria-label')).toBe('Weight (kg)');
    expect((screen.getByRole('textbox', { name: 'Reps' }) as HTMLInputElement).getAttribute('aria-label')).toBe('Reps');
    const details = screen.getByRole('button', { name: 'Details for Underhand Lat Pulldown' });
    expect(details.getAttribute('href')).toBeNull();
    expect(details.outerHTML).not.toContain('%20');
    fireEvent.click(details);
    expect(location.hash).toBe('#/exercises/Underhand%20Lat%20Pulldown');
  });

  it('steps the weight with the plus button', async () => {
    show();
    fireEvent.click(await screen.findByRole('button', { name: 'Weight (kg) plus' }));
    expect((screen.getByRole('textbox', { name: 'Weight (kg)' }) as HTMLInputElement).value).toBe('65');
  });

  it('has the session name in the title bar with a calendar and a … menu', async () => {
    show();
    expect((await screen.findByRole('heading', { level: 1 })).textContent).toBe('Pull A');
    expect(screen.getByRole('link', { name: 'Calendar' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'More actions' })).toBeTruthy();
    expect(screen.getByText('Friday 11 December')).toBeTruthy();
  });

  it('the menu holds Different session, Log a workout and Overview', async () => {
    show();
    fireEvent.click(await screen.findByRole('button', { name: 'More actions' }));
    expect(await screen.findByRole('menuitem', { name: 'Do a different session' })).toBeTruthy();
    expect(screen.getByRole('menuitem', { name: 'Log a workout' }).getAttribute('href')).toBe('#/oneoff');
    expect(screen.getByRole('menuitem', { name: 'Overview' }).getAttribute('href')).toBe('#/today/overview');
    expect(screen.getByRole('menuitem', { name: 'Do a different session' }).getAttribute('aria-disabled')).toBeNull();
  });

  it('Different session is disabled once a set is logged', async () => {
    show();
    fireEvent.click(await screen.findByRole('button', { name: 'Log set 1' }));
    await screen.findByRole('button', { name: '62.5 × 8 Edit set 1' });
    await waitFor(async () => expect((await store.readLogs('sam'))['2026-12-11']?.actual.length).toBeGreaterThan(0));
    await waitFor(() => expect(screen.getByRole('button', { name: 'Log set 2' })).toBeTruthy());
    fireEvent.click(screen.getByRole('button', { name: 'More actions' }));
    const item = await screen.findByRole('menuitem', { name: 'Do a different session' });
    await waitFor(() => expect(item.getAttribute('aria-disabled')).toBe('true'));
  });

  it('the title bar links to the calendar', async () => {
    show();
    const calendar = await screen.findByRole('link', { name: 'Calendar' });
    expect(calendar.getAttribute('data-href')).toBe('#/today/calendar');
  });

  it('from 1024 px lists the exercises on the left and shows the open one with its entry on the right', async () => {
    sizeWindow(1280, 800);
    show();
    const list = await screen.findByRole('list', { name: 'Exercises' });
    expect(list.children).toHaveLength(2);
    expect(list.querySelector('[aria-current="step"]')?.textContent).toContain('Underhand Lat Pulldown');
    expect(within(list).queryByRole('heading')).toBeNull();
    const open = screen.getByRole('list', { name: 'Open exercise' });
    expect(within(open).getByRole('heading', { name: 'Underhand Lat Pulldown' })).toBeTruthy();
    expect(within(open).getByRole('button', { name: 'Log set 1' })).toBeTruthy();
  });

  it('from 1024 px picking an exercise in the list opens it on the right', async () => {
    sizeWindow(1280, 800);
    show();
    const list = await screen.findByRole('list', { name: 'Exercises' });
    fireEvent.click(within(list).getByRole('button', { name: /Cable Curl/ }));
    const open = screen.getByRole('list', { name: 'Open exercise' });
    expect(await within(open).findByRole('heading', { name: 'Cable Curl' })).toBeTruthy();
    expect(list.querySelector('[aria-current="step"]')?.textContent).toContain('Cable Curl');
  });

  it('under 1024 px keeps one column with the open exercise expanded in the list', async () => {
    sizeWindow(390, 800);
    show();
    const list = await screen.findByRole('list', { name: 'Exercises' });
    expect(within(list).getByRole('heading', { name: 'Underhand Lat Pulldown' })).toBeTruthy();
    expect(screen.queryByRole('list', { name: 'Open exercise' })).toBeNull();
  });

  it('in phone landscape the title bar is compact: its heading is the one-line Subtitle1', async () => {
    sizeWindow(740, 360);
    show();
    const title = await screen.findByRole('heading', { level: 1 });
    expect(title.className).toContain('fui-Subtitle1');
  });

  it('in portrait the title bar is the large Title2', async () => {
    sizeWindow(390, 800);
    show();
    const title = await screen.findByRole('heading', { level: 1 });
    expect(title.className).toContain('fui-Title2');
  });
});
