import { FluentProvider, webLightTheme } from '@fluentui/react-components';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import exercises from '../../../exercises.json';
import { createFsStore, type WritableStore } from '../../../lib/store/fs-store';
import { memoryFs } from '../../../lib/store/memory-fs';
import type { ExerciseNames } from '../../../lib/types';
import { sampleFiles } from '../../data/sample';
import { useSettingsStore } from '../../shared/settings';
import { CalendarScreen } from './CalendarScreen';

let store: WritableStore;
beforeEach(() => {
  useSettingsStore.setState({ units: 'metric', leftHanded: false });
  vi.useFakeTimers({ toFake: ['Date'], now: new Date('2026-12-11T09:00:00') });
  store = createFsStore(memoryFs({ ...sampleFiles }), exercises as ExerciseNames);
});
afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

const show = () =>
  render(
    <FluentProvider theme={webLightTheme}>
      <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
        <CalendarScreen store={store} back="#/today" />
      </QueryClientProvider>
    </FluentProvider>,
  );

describe('CalendarScreen', () => {
  it('shows this month with today selected, and a past day opens in Results', async () => {
    show();
    const today = await screen.findByRole('button', { name: '11 Pull A planned, Fri' });
    expect(today.getAttribute('aria-current')).toBe('date');
    expect(today.getAttribute('aria-pressed')).toBe('true');
    fireEvent.click(screen.getByRole('button', { name: '8 Pull A done, Tue' }));
    const panel = screen.getByRole('region', { name: "Tue Dec. 8 '26" });
    expect(within(panel).getByRole('link').getAttribute('href')).toBe('#/history/2026-12-08');
  });

  it('changes month, and says when a day has nothing', async () => {
    show();
    fireEvent.click(await screen.findByRole('button', { name: 'Next month' }));
    expect(screen.getByRole('heading', { name: 'January 2027' })).toBeTruthy();
    expect(screen.getByText('Nothing on this day.')).toBeTruthy();
  });
});
