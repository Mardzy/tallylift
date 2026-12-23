import { FluentProvider, webLightTheme } from '@fluentui/react-components';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import * as React from 'react';
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import exercises from '../../../exercises.json';
import { createFsStore, type WritableStore } from '../../../lib/store/fs-store';
import { memoryFs } from '../../../lib/store/memory-fs';
import type { ExerciseNames } from '../../../lib/types';
import { DataProvider } from '../../data/hooks';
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
beforeEach(() => {
  useSettingsStore.setState({ units: 'metric', leftHanded: false });
  vi.useFakeTimers({ toFake: ['Date'], now: new Date('2026-12-11T18:00:00') });
  store = createFsStore(memoryFs({ ...sampleFiles }), exercises as ExerciseNames);
});
afterEach(() => {
  vi.unstubAllGlobals();
  cleanup();
  localStorage.clear();
  useTrainProgressStore.setState({ days: {} });
  vi.useRealTimers();
});

/** Like the shell: every write bumps the revision, so the split is read again. */
function Harness({ client }: { client: QueryClient }) {
  const [revision, setRevision] = React.useState(0);
  const onChanged = () => {
    setRevision(r => r + 1);
    void client.invalidateQueries();
  };
  return <TrainScreen store={store} revision={revision} onChanged={onChanged} />;
}

function show() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  render(
    <FluentProvider theme={webLightTheme}>
      <QueryClientProvider client={client}>
        <DataProvider source={storeSource(store)} revision={0}>
          <Harness client={client} />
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
  it('shows the day, its exercises and the entry prefilled from the target', async () => {
    show();
    expect(await screen.findByRole('heading', { name: 'Underhand Lat Pulldown' })).toBeTruthy();
    expect(screen.getByRole('list', { name: 'Exercises' }).children).toHaveLength(2);
    expect((screen.getByRole('textbox', { name: 'Weight (kg)' }) as HTMLInputElement).value).toBe('62.5');
    expect((screen.getByRole('textbox', { name: 'Reps' }) as HTMLInputElement).value).toBe('8');
    expect(screen.getByText('0/2 done')).toBeTruthy();
  });

  it('logs a set, writes it to the day, moves to the next set and starts the rest timer', async () => {
    show();
    fireEvent.click(await screen.findByRole('button', { name: 'Log set 1' }));
    expect(await screen.findByRole('button', { name: 'Edit set 1' })).toBeTruthy();
    await waitFor(() => expect(screen.getByRole('button', { name: 'Log set 2' })).toBeTruthy());
    expect(screen.getByText('Rest 0:00')).toBeTruthy();
    const files = await store.readLogs('sam');
    expect(JSON.stringify(files)).toContain('Underhand Lat Pulldown');
  });

  it('steps the weight with the plus button', async () => {
    show();
    fireEvent.click(await screen.findByRole('button', { name: 'Weight (kg) plus' }));
    expect((screen.getByRole('textbox', { name: 'Weight (kg)' }) as HTMLInputElement).value).toBe('65');
  });

  it('has the session name in the title bar with a calendar and a … menu', async () => {
    show();
    expect((await screen.findByRole('heading', { level: 1 })).textContent).toBe('Pull A');
    expect(screen.getByRole('button', { name: 'Pick a day' })).toBeTruthy();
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
    await screen.findByRole('button', { name: 'Edit set 1' });
    await waitFor(async () => expect((await store.readLogs('sam'))['2026-12-11']?.actual.length).toBeGreaterThan(0));
    await waitFor(() => expect(screen.getByRole('button', { name: 'Log set 2' })).toBeTruthy());
    fireEvent.click(screen.getByRole('button', { name: 'More actions' }));
    const item = await screen.findByRole('menuitem', { name: 'Do a different session' });
    await waitFor(() => expect(item.getAttribute('aria-disabled')).toBe('true'));
  });

  it('the calendar shows this week: today and logged days open, other days do not', async () => {
    show();
    fireEvent.click(await screen.findByRole('button', { name: 'Pick a day' }));
    const logged = await screen.findByRole('link', { name: 'Tue 8, logged' });
    expect(logged.getAttribute('href')).toBe('#/history/2026-12-08');
    expect(screen.getByRole('button', { name: 'Fri 11, logged' }).getAttribute('aria-current')).toBe('date');
    expect((screen.getByRole('button', { name: 'Mon 7, no workout logged' }) as HTMLButtonElement).disabled).toBe(true);
    expect(screen.getByRole('link', { name: 'Older days: open Results' }).getAttribute('href')).toBe('#/history');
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

  it('in portrait the title bar is the large Title3', async () => {
    sizeWindow(390, 800);
    show();
    const title = await screen.findByRole('heading', { level: 1 });
    expect(title.className).toContain('fui-Title3');
  });
});
