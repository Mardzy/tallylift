import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, cleanup, renderHook, waitFor } from '@testing-library/react';
import type * as React from 'react';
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
import { useDayViewState } from './useDayViewState';

vi.mock('../../toast', () => ({ showToast: vi.fn() }));

let store: WritableStore;
beforeEach(() => {
  useSettingsStore.setState({ units: 'metric', leftHanded: true });
  store = createFsStore(memoryFs({ ...sampleFiles }), exercises as ExerciseNames);
});
afterEach(cleanup);

const CARDIO_PATH = 'athletes/sam/log/2026-12-20.md';
const CARDIO_TEXT =
  '---\ndate: 2026-12-20\nsession: Cardio\nstatus: done\n---\n\n## Cardio\n- Run 30min Z2, 5km — easy\n- Spin 45min — 520 kcal\n';
function cardioStore() {
  const fs = memoryFs({ ...sampleFiles, [CARDIO_PATH]: CARDIO_TEXT });
  store = createFsStore(fs, exercises as ExerciseNames);
  return fs;
}

function setup(day: string) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const wrapper = ({ children }: { children: React.ReactNode }) => (
    <QueryClientProvider client={client}>
      <DataProvider source={storeSource(store)}>{children}</DataProvider>
    </QueryClientProvider>
  );
  return renderHook(() => useDayViewState({ store, day }), { wrapper });
}

describe('useDayViewState', () => {
  it('loads, then is a workout for a logged day, with the settings', async () => {
    const { result } = setup('2026-12-08');
    expect(result.current.mode).toBe('loading');
    await waitFor(() => expect(result.current.mode).toBe('workout'));
    expect(result.current.train.date).toBe('2026-12-08');
    expect(result.current.mirrored).toBe(true);
    expect(result.current.units).toBe('metric');
  });

  it('is none for a day with no workout', async () => {
    const { result } = setup('2020-01-01');
    await waitFor(() => expect(result.current.mode).toBe('none'));
  });

  it('is activities for a day with only a Cardio section, and carries them', async () => {
    store = createFsStore(
      memoryFs({
        ...sampleFiles,
        'athletes/sam/log/2026-12-20.md':
          '---\ndate: 2026-12-20\nsession: Cardio\nstatus: done\n---\n\n## Cardio\n- Spin 45min — 520 kcal\n',
      }),
      exercises as ExerciseNames,
    );
    const { result } = setup('2026-12-20');
    await waitFor(() => expect(result.current.mode).toBe('activities'));
    expect(result.current.activities.map(a => [a.name, a.minutes, a.calories])).toEqual([['Spin', 45, 520]]);
  });

  it('deletes the Nth activity, offers Undo, and Undo writes the line back as it was (zone and distance kept)', async () => {
    const fs = cardioStore();
    const { result } = setup('2026-12-20');
    await waitFor(() => expect(result.current.mode).toBe('activities'));
    await act(() => result.current.onDeleteActivity(0));
    await waitFor(() => expect(result.current.activities.map(a => a.name)).toEqual(['Spin']));
    expect(await fs.readText(CARDIO_PATH)).not.toContain('Run');
    const [text, action] = vi.mocked(showToast).mock.calls.at(-1)!;
    expect(text).toBe('Run deleted');
    expect(action?.label).toBe('Undo');
    await act(async () => {
      await action!.run();
    });
    await waitFor(() => expect(result.current.activities.map(a => a.name)).toEqual(['Spin', 'Run']));
    expect(await fs.readText(CARDIO_PATH)).toContain('- Run 30min Z2, 5km — easy');
  });

  it('deleting the last activity of a cardio-only day removes the day; Undo brings it back', async () => {
    const fs = cardioStore();
    const { result } = setup('2026-12-20');
    await waitFor(() => expect(result.current.mode).toBe('activities'));
    await act(() => result.current.onDeleteActivity(0));
    await act(() => result.current.onDeleteActivity(0));
    await waitFor(() => expect(result.current.mode).toBe('none'));
    expect(await fs.exists(CARDIO_PATH)).toBe(false);
    const [, action] = vi.mocked(showToast).mock.calls.at(-1)!;
    await act(async () => {
      await action!.run();
    });
    await waitFor(() => expect(result.current.mode).toBe('activities'));
    expect(result.current.activities.map(a => a.name)).toEqual(['Spin']);
  });

  it('says why when a delete fails, and writes nothing', async () => {
    cardioStore();
    const { result } = setup('2026-12-20');
    await waitFor(() => expect(result.current.mode).toBe('activities'));
    vi.spyOn(store, 'removeActivity').mockRejectedValueOnce(new Error('read-only folder'));
    await act(() => result.current.onDeleteActivity(0));
    await waitFor(() => expect(result.current.activityError).toBe('Not deleted: read-only folder'));
    expect(result.current.activities).toHaveLength(2);
  });

  it('refuses to delete when the file changed under the page: nothing written, the day shown again as it is', async () => {
    const fs = cardioStore();
    const { result } = setup('2026-12-20');
    await waitFor(() => expect(result.current.activities.map(a => a.name)).toEqual(['Run', 'Spin']));
    // Another device took the Run line off: place 0 is now the Spin.
    await fs.writeText(CARDIO_PATH, CARDIO_TEXT.replace('- Run 30min Z2, 5km — easy\n', ''));
    await act(() => result.current.onDeleteActivity(0));
    await waitFor(() => expect(result.current.activityError).toMatch(/^This day changed/));
    expect(await fs.readText(CARDIO_PATH)).toContain('- Spin 45min — 520 kcal');
    await waitFor(() => expect(result.current.activities.map(a => a.name)).toEqual(['Spin']));
  });

  it('a failed Undo says so on the page and in a toast, and a second tap on Undo writes the line once', async () => {
    const fs = cardioStore();
    const { result } = setup('2026-12-20');
    await waitFor(() => expect(result.current.mode).toBe('activities'));
    await act(() => result.current.onDeleteActivity(0));
    await act(() => result.current.onDeleteActivity(0));
    await waitFor(() => expect(result.current.mode).toBe('none'));
    const [, action] = vi.mocked(showToast).mock.calls.at(-1)!;
    const append = vi.spyOn(store, 'appendActivity').mockRejectedValueOnce(new Error('disk full'));
    await act(async () => {
      await action!.run();
    });
    expect(result.current.activityError).toBe('Not restored: disk full');
    expect(vi.mocked(showToast).mock.calls.at(-1)![0]).toBe('Not restored: disk full');
    expect(await fs.exists(CARDIO_PATH)).toBe(false);
    // Tapped twice at once: one write.
    await act(async () => {
      await Promise.all([action!.run(), action!.run()]);
    });
    expect(append).toHaveBeenCalledTimes(2);
    await waitFor(() => expect(result.current.activityError).toBeNull());
    await waitFor(() => expect(result.current.activities.map(a => a.name)).toEqual(['Spin']));
  });
});
