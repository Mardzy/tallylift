import { FluentProvider, webLightTheme } from '@fluentui/react-components';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import exercises from '../../../exercises.json';
import { createFsStore } from '../../../lib/store/fs-store';
import { memoryFs } from '../../../lib/store/memory-fs';
import type { ExerciseNames } from '../../../lib/types';
import { DataProvider } from '../../data/hooks';
import { sampleFiles } from '../../data/sample';
import { storeSource } from '../../data/source';
import { useSettingsStore } from '../../shared/settings';
import { OverviewScreen } from './OverviewScreen';
import { useTrainProgressStore } from '../../shared/storage/useTrainProgressStore';

beforeEach(() => useSettingsStore.setState({ units: 'metric', leftHanded: false }));
afterEach(() => {
  cleanup();
  localStorage.clear();
  useTrainProgressStore.setState({ days: {} });
});

describe('OverviewScreen', () => {
  it('lists every exercise with its progress, then the session rules, with Back to Train', async () => {
    const store = createFsStore(memoryFs({ ...sampleFiles }), exercises as ExerciseNames);
    render(
      <FluentProvider theme={webLightTheme}>
        <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
          <DataProvider source={storeSource(store)}>
            <OverviewScreen store={store} back="#/today" />
          </DataProvider>
        </QueryClientProvider>
      </FluentProvider>,
    );
    expect((await screen.findByRole('heading', { level: 1 })).textContent).toBe('Overview');
    expect(await screen.findByText('Underhand Lat Pulldown')).toBeTruthy();
    expect(screen.getByText('Cable Curl')).toBeTruthy();
    expect(screen.getByText('0/3')).toBeTruthy();
    expect(screen.getByText('10 clean reps on a set moves it up next session.')).toBeTruthy();
    expect(screen.getByRole('link', { name: 'Back to Train' }).getAttribute('data-href')).toBe('#/today');
  });

  it('says there is nothing to show, with no empty list or rules, when there is no session (#934)', async () => {
    const bare = Object.fromEntries(Object.entries(sampleFiles).filter(([path]) => !/program\.md$|\/log\//.test(path)));
    const store = createFsStore(memoryFs(bare), exercises as ExerciseNames);
    render(
      <FluentProvider theme={webLightTheme}>
        <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
          <DataProvider source={storeSource(store)}>
            <OverviewScreen store={store} back="#/today" />
          </DataProvider>
        </QueryClientProvider>
      </FluentProvider>,
    );
    expect(await screen.findByRole('heading', { level: 2, name: 'Nothing to show' })).toBeTruthy();
    expect(screen.queryByText(/10 clean reps/)).toBeNull();
  });
});
