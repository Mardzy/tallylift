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
import { showToast } from '../../toast';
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

const CARDIO_DAY = '2026-12-20';
const cardioFile = (extra = '') =>
  `---\ndate: ${CARDIO_DAY}\nsession: Cardio\nstatus: done\n---\n${extra}\n## Cardio\n- Spin 45min — 520 kcal, hard class\n- Run 30min\n`;

function showWith(files: Record<string, string>, day: string) {
  store = createFsStore(memoryFs({ ...sampleFiles, ...files }), exercises as ExerciseNames);
  show(day);
}

function show(day: string) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  render(
    <FluentProvider theme={webLightTheme}>
      <QueryClientProvider client={client}>
        <DataProvider source={storeSource(store)}>
          <DayView store={store} day={day} />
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
    expect(screen.queryByRole('columnheader', { name: 'Logged' })).toBeNull(); // every exercise finished: none starts open
    const list = screen.getByRole('list', { name: 'Exercises' });
    fireEvent.click(list.querySelector('button')!);
    expect(screen.getAllByRole('columnheader', { name: 'Logged' }).length).toBeGreaterThan(0);
    expect(screen.queryByRole('columnheader', { name: 'Today' })).toBeNull();
  });

  it('says there is no workout on a day with none, with a link back to Results', async () => {
    show('2020-01-01');
    await waitFor(() => expect(screen.getByRole('heading', { name: 'No workout logged' })).toBeTruthy());
    expect(screen.getByText("There is no workout logged on Jan. 1 '20.")).toBeTruthy();
    expect(screen.getByRole('link', { name: 'Back to Results' }).getAttribute('href')).toBe('#/history');
  });

  it('opens a day with only activities as its list: name, minutes, calories and note', async () => {
    showWith({ [`athletes/sam/log/${CARDIO_DAY}.md`]: cardioFile() }, CARDIO_DAY);
    const region = await screen.findByRole('region', { name: 'Activities' });
    expect(region.textContent).toContain("Activities · Dec. 20 '26");
    const rows = screen.getAllByRole('listitem');
    expect(rows).toHaveLength(2);
    expect(rows[0]!.textContent).toBe('Spin45 min · 520 kcalhard classDelete');
    expect(rows[1]!.textContent).toBe('Run30 minDelete');
    expect(screen.queryByRole('region', { name: 'Past workout' })).toBeNull();
    expect(screen.queryByRole('heading', { name: 'No workout logged' })).toBeNull();
  });

  it('shows the activities under the lifting on a day with both', async () => {
    const lifted = sampleFiles['athletes/sam/log/2026-12-08.md'] ?? '';
    showWith(
      { 'athletes/sam/log/2026-12-08.md': `${lifted.trimEnd()}\n\n## Cardio\n- Hockey 60min — 700 kcal\n` },
      '2026-12-08',
    );
    await screen.findByRole('region', { name: 'Past workout' });
    const region = await screen.findByRole('region', { name: 'Activities' });
    expect(region.textContent).toContain('Hockey60 min · 700 kcal');
  });

  it('Delete takes an activity off the day, with the others kept', async () => {
    showWith({ [`athletes/sam/log/${CARDIO_DAY}.md`]: cardioFile() }, CARDIO_DAY);
    fireEvent.click(await screen.findByRole('button', { name: 'Delete Spin' }));
    await waitFor(() => expect(screen.queryByRole('button', { name: 'Delete Spin' })).toBeNull());
    expect(screen.getByRole('button', { name: 'Delete Run' })).toBeTruthy();
  });

  it('a failed Undo on a day that just emptied still shows its error', async () => {
    showWith({ [`athletes/sam/log/${CARDIO_DAY}.md`]: cardioFile() }, CARDIO_DAY);
    fireEvent.click(await screen.findByRole('button', { name: 'Delete Spin' }));
    await waitFor(() => expect(screen.queryByRole('button', { name: 'Delete Spin' })).toBeNull());
    fireEvent.click(screen.getByRole('button', { name: 'Delete Run' }));
    await screen.findByRole('heading', { name: 'No workout logged' });
    vi.spyOn(store, 'appendActivity').mockRejectedValueOnce(new Error('disk full'));
    const [, action] = vi.mocked(showToast).mock.calls.at(-1)!;
    await action!.run();
    expect((await screen.findByRole('alert')).textContent).toBe('Not restored: disk full');
  });

  it('after a delete, focus goes to the section heading, not to the page', async () => {
    showWith({ [`athletes/sam/log/${CARDIO_DAY}.md`]: cardioFile() }, CARDIO_DAY);
    fireEvent.click(await screen.findByRole('button', { name: 'Delete Spin' }));
    await waitFor(() => expect(screen.queryByRole('button', { name: 'Delete Spin' })).toBeNull());
    await waitFor(() => expect(document.activeElement?.textContent).toBe("Activities · Dec. 20 '26"));
  });
});
