import { FluentProvider, webLightTheme } from '@fluentui/react-components';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { cleanup, render, screen, waitFor } from '@testing-library/react';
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
import { DayView } from './DayView';
import { useTrainProgressStore } from '../../shared/storage/useTrainProgressStore';

vi.mock('../../toast', () => ({ showToast: vi.fn() }));
stubNoAnimation();

let store: WritableStore;
beforeEach(() => {
  useSettingsStore.setState({ units: 'metric', leftHanded: false });
  store = createFsStore(memoryFs({ ...sampleFiles }), exercises as ExerciseNames);
});
afterEach(() => {
  cleanup();
  localStorage.clear();
  useTrainProgressStore.setState({ days: {} });
});

function show(day: string) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  render(
    <FluentProvider theme={webLightTheme}>
      <QueryClientProvider client={client}>
        <DataProvider source={storeSource(store)} revision={0}>
          <DayView store={store} revision={0} day={day} onChanged={() => undefined} />
        </DataProvider>
      </QueryClientProvider>
    </FluentProvider>,
  );
}

describe('DayView', () => {
  it('shows a logged day as a past workout with its exercises and set entry', async () => {
    show('2026-12-08');
    const region = await screen.findByRole('region', { name: 'Past workout' });
    expect(region.textContent).toContain("Dec. 8 '26");
    expect(screen.getByRole('list', { name: 'Exercises' })).toBeTruthy();
    expect(screen.queryByRole('link', { name: "Back to today's workout" })).toBeNull();
    expect(region.textContent).toMatch(/^\S.* · Dec\. 8 '26/);
    expect(region.textContent).toMatch(/\d+\/\d+ done/);
    expect(screen.getAllByRole('columnheader', { name: 'Logged' }).length).toBeGreaterThan(0);
    expect(screen.queryByRole('columnheader', { name: 'Today' })).toBeNull();
  });

  it('says there is no workout on a day with none, with a link back to Results', async () => {
    show('2020-01-01');
    await waitFor(() => expect(screen.getByRole('heading', { name: 'No workout logged' })).toBeTruthy());
    expect(screen.getByText("There is no workout logged on Jan. 1 '20.")).toBeTruthy();
    expect(screen.getByRole('link', { name: 'Back to Results' }).getAttribute('href')).toBe('#/history');
  });
});
