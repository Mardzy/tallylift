import { FluentProvider, webLightTheme } from '@fluentui/react-components';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import exercises from '../../../exercises.json';
import { createFsStore, type WritableStore } from '../../../lib/store/fs-store';
import { memoryFs } from '../../../lib/store/memory-fs';
import type { ExerciseNames } from '../../../lib/types';
import { DataProvider } from '../../data/hooks';
import { sampleFiles } from '../../data/sample';
import { storeSource } from '../../data/source';
import { useSettingsStore } from '../../shared/settings';
import { TrainScreen } from './TrainScreen';

vi.mock('../../toast', () => ({ showToast: vi.fn() }));

let store: WritableStore;
beforeEach(() => {
  useSettingsStore.setState({ units: 'metric', leftHanded: false });
  vi.useFakeTimers({ toFake: ['Date'], now: new Date('2026-12-11T18:00:00') });
  store = createFsStore(memoryFs({ ...sampleFiles }), exercises as ExerciseNames);
});
afterEach(() => {
  cleanup();
  localStorage.clear();
  vi.useRealTimers();
});

function show() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  render(
    <FluentProvider theme={webLightTheme}>
      <QueryClientProvider client={client}>
        <DataProvider source={storeSource(store)} revision={0}>
          <TrainScreen store={store} revision={0} onChanged={() => client.invalidateQueries()} />
        </DataProvider>
      </QueryClientProvider>
    </FluentProvider>,
  );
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
});
