import { FluentProvider, webLightTheme } from '@fluentui/react-components';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import exercises from '../../../exercises.json';
import { createFsStore, type WritableStore } from '../../../lib/store/fs-store';
import { memoryFs } from '../../../lib/store/memory-fs';
import type { ExerciseNames } from '../../../lib/types';
import { sampleFiles } from '../../data/sample';
import { useSettingsStore } from '../../shared/settings';
import { stubNoAnimation } from '../../ui/noAnimation';
import { CalendarScreen } from './CalendarScreen';

let store: WritableStore;
beforeAll(stubNoAnimation);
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

  it('plans an empty day in one tap, marking the next session of the rotation', async () => {
    show();
    fireEvent.click(await screen.findByRole('button', { name: '15, Tue' }));
    const panel = screen.getByRole('region', { name: "Tue Dec. 15 '26" });
    expect(within(panel).getByRole('button', { name: /Next in your rotation/ })).toBeTruthy();
    expect(within(panel).getByRole('link', { name: 'Add activity' }).getAttribute('href')).toBe(
      '#/activity/2026-12-15',
    );
    fireEvent.click(within(panel).getByRole('button', { name: /Plan Push A/ }));
    expect(await screen.findByRole('button', { name: '15 Push A planned, Tue' })).toBeTruthy();
    expect(within(panel).getByRole('button', { name: 'Change session' })).toBeTruthy();
    expect(within(panel).queryByRole('button', { name: /^Plan / })).toBeNull();
  });

  it('changes, moves and removes a planned day', async () => {
    show();
    fireEvent.click(await screen.findByRole('button', { name: '15, Tue' }));
    fireEvent.click(await screen.findByRole('button', { name: /Plan Push A/ }));
    fireEvent.click(await screen.findByRole('button', { name: 'Change session' }));
    // Fluent can mark a sheet aria-hidden until focus lands in it, which jsdom does late under load (#218).
    const change = await screen.findByRole('dialog', { name: 'Change session', hidden: true });
    fireEvent.click(await within(change).findByRole('radio', { name: 'Pull A', hidden: true }));
    fireEvent.click(await within(change).findByRole('button', { name: 'Change it', hidden: true }));
    expect(await screen.findByRole('button', { name: '15 Pull A planned, Tue' })).toBeTruthy();
    fireEvent.click(await screen.findByRole('button', { name: 'Change day' }));
    const move = await screen.findByRole('dialog', { name: 'Change day', hidden: true });
    fireEvent.change(await within(move).findByLabelText('New day'), { target: { value: '2027-01-05' } });
    fireEvent.click(within(move).getByRole('button', { name: 'Move it', hidden: true }));
    const moved = await screen.findByRole('button', { name: '5 Pull A planned, Tue' });
    expect(moved.getAttribute('aria-pressed')).toBe('true');
    fireEvent.click(await screen.findByRole('button', { name: 'Remove plan' }));
    expect(await screen.findByRole('button', { name: '5, Tue' })).toBeTruthy();
  });

  it('says why an empty day offers no plan, and offers no other session, with the split paused', async () => {
    await store.setSplitStatus('sam', 'paused');
    show();
    expect(await screen.findByRole('button', { name: 'Remove plan' })).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Change session' })).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: '15, Tue' }));
    expect(
      screen.getByText('Nothing to plan: your split is paused or ended, or has no session with exercises'),
    ).toBeTruthy();
  });

  it('removes and re-plans today from the calendar', async () => {
    show();
    fireEvent.click(await screen.findByRole('button', { name: 'Remove plan' }));
    fireEvent.click(await screen.findByRole('button', { name: /Plan Push A/ }));
    expect(await screen.findByRole('button', { name: '11 Push A planned, Fri' })).toBeTruthy();
  });

  it('offers no actions on a past day', async () => {
    show();
    fireEvent.click(await screen.findByRole('button', { name: '9, Wed' }));
    const panel = screen.getByRole('region', { name: "Wed Dec. 9 '26" });
    expect(within(panel).queryByRole('button')).toBeNull();
    expect(within(panel).queryByRole('link')).toBeNull();
  });
});
