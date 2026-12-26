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

  it('marks an activity on a day that also has a session', async () => {
    const files = { ...sampleFiles };
    const path = 'athletes/sam/log/2026-12-08.md';
    files[path] = `${files[path]}\n## Cardio\n- Hockey 60min\n`;
    store = createFsStore(memoryFs(files), exercises as ExerciseNames);
    show();
    const day = await screen.findByRole('button', { name: '8 Pull A done, Tue, activity' });
    expect(day.querySelector('[data-mark="activity"]')).toBeTruthy();
    expect(day.textContent).toContain('Pull A');
  });

  it('opens an activity from today in its day page, since Train does not list it', async () => {
    const files = { ...sampleFiles };
    const path = 'athletes/sam/log/2026-12-11.md';
    files[path] = `${files[path]}\n## Cardio\n- Hockey 60min\n`;
    store = createFsStore(memoryFs(files), exercises as ExerciseNames);
    show();
    const hockey = await screen.findByRole('link', { name: /Hockey/ });
    expect(hockey.getAttribute('href')).toBe('#/history/2026-12-11');
  });

  it('names a past plan that was skipped as not done', async () => {
    const files = { ...sampleFiles };
    const path = 'athletes/sam/log/2026-12-11.md';
    files[path] = files[path]!.replace('status: planned', 'status: skipped');
    vi.setSystemTime(new Date('2026-12-12T09:00:00'));
    store = createFsStore(memoryFs(files), exercises as ExerciseNames);
    show();
    expect(await screen.findByRole('button', { name: '11 Pull A not done, Fri' })).toBeTruthy();
  });

  it('moves a missed plan along, as Train does', async () => {
    vi.setSystemTime(new Date('2026-12-14T09:00:00'));
    show();
    expect(await screen.findByRole('button', { name: '14 Pull A planned, Mon' })).toBeTruthy();
    expect(screen.getByRole('button', { name: '11, Fri' })).toBeTruthy();
  });

  it('changes month, and says when a day has nothing', async () => {
    show();
    fireEvent.click(await screen.findByRole('button', { name: 'Next month' }));
    expect(screen.getByRole('heading', { name: 'January 2027' })).toBeTruthy();
    expect(screen.getByText('Nothing on this day.')).toBeTruthy();
  });
});
