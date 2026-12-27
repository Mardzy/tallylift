import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, cleanup, renderHook, waitFor } from '@testing-library/react';
import type * as React from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { todayIso } from '../../../lib/dates';
import { createFsStore, type WritableStore } from '../../../lib/store/fs-store';
import { memoryFs } from '../../../lib/store/memory-fs';
import type { ExerciseNames } from '../../../lib/types';
import { trackHistory } from '../../shared/forms';
import { setSettings } from '../../shared/settings';
import { useLogWorkoutState } from './useLogWorkoutState';

const toast = vi.hoisted(() => ({ showToast: vi.fn() }));
vi.mock('../../toast', () => toast);

const names: ExerciseNames = {
  Squat: { name: 'Squat', kit: '', side: '' },
  Bench: { name: 'Bench', kit: '', side: '' },
};
const PROGRAM = `# Program: Test

## Meta
- rotation: Push

## Sessions

### Push
| Exercise | Sets | RPE | Notes |
|---|---|---|---|
| Bench | 3 x 8-12 | | |
| Squat | 2 x 5 | | |
`;

let store: WritableStore;
const files = (extra: Record<string, string> = {}) => ({
  '.coach.json': JSON.stringify({ default_athlete: 'paul' }),
  'athletes/paul/program.md': PROGRAM,
  ...extra,
});
function setup(initial = files(), back: string | null = null) {
  store = createFsStore(memoryFs(initial), names);
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const wrapper = ({ children }: { children: React.ReactNode }) => (
    <QueryClientProvider client={client}>{children}</QueryClientProvider>
  );
  return renderHook(() => useLogWorkoutState({ store, back }), { wrapper });
}
const ready = (r: ReturnType<typeof setup>) => waitFor(() => expect(r.result.current.status).toBe('ready'));
const add = (r: ReturnType<typeof setup>, id: string) => act(() => r.result.current.onAdd(id));

beforeEach(() => {
  history.replaceState(null, '', '#/oneoff');
  setSettings({ units: 'metric', leftHanded: false });
  toast.showToast.mockClear();
});
afterEach(cleanup);

describe('useLogWorkoutState', () => {
  it('starts blank, with the saved sessions to copy and Back to Train', async () => {
    const r = setup();
    await ready(r);
    expect(r.result.current.name).toBe('Workout');
    expect(r.result.current.rows).toEqual([]);
    expect(r.result.current.sessions.map(s => s.name)).toEqual(['Push']);
    expect(r.result.current.back).toBe('#/today');
  });

  it('copies a session into the rows and names it for today', async () => {
    const r = setup();
    await ready(r);
    act(() => r.result.current.onCopy(null, { value: 'Push' }));
    expect(r.result.current.name).toBe('Push (today)');
    expect(r.result.current.rows).toEqual([
      { exercise: 'Bench', sets: 3, reps: '8-12' },
      { exercise: 'Squat', sets: 2, reps: '5' },
    ]);
  });

  it('adds, edits, moves and removes rows', async () => {
    const r = setup();
    await ready(r);
    add(r, 'Squat');
    add(r, 'Bench');
    act(() => r.result.current.patchRow(1, { sets: 5 }));
    act(() => r.result.current.move(1, -1));
    expect(r.result.current.rows.map(x => [x.exercise, x.sets])).toEqual([
      ['Bench', 5],
      ['Squat', 3],
    ]);
    act(() => r.result.current.remove(0));
    expect(r.result.current.rows.map(x => x.exercise)).toEqual(['Squat']);
  });

  it('says what is wrong and writes nothing', async () => {
    const r = setup();
    await ready(r);
    act(() => r.result.current.onName(null, { value: '' }));
    await act(async () => r.result.current.onStart());
    expect(r.result.current.error).toBe('Give the workout a name. Add at least one exercise');
    expect(await store.readLogs('paul')).toEqual({});
  });

  it('plans today from the rows, tells the screen and goes to Train', async () => {
    const r = setup();
    await ready(r);
    act(() => r.result.current.onName(null, { value: 'Legs with a friend' }));
    add(r, 'Squat');
    act(() => r.result.current.patchRow(0, { sets: 2, reps: '10' }));
    await act(async () => r.result.current.onStart());
    const day = (await store.readLogs('paul'))[todayIso()];
    expect(day?.plan.map(p => p.exercise)).toEqual(['Squat']);
    expect(day?.session).toBe('Legs with a friend');
    expect(toast.showToast).toHaveBeenCalledWith('Legs with a friend is ready');
    expect(location.hash).toBe('#/today');
  });

  it('cannot start once today has logged sets', async () => {
    const log = `---\ndate: ${todayIso()}\nsession: Push\nstatus: planned\n---\n\n## Plan\n- Bench: 60 x 8\n\n## Actual\n- Bench: 60x8\n`;
    const r = setup(files({ [`athletes/paul/log/${todayIso()}.md`]: log }));
    await ready(r);
    await waitFor(() => expect(r.result.current.startedToday).toBe(true));
    add(r, 'Squat');
    await act(async () => r.result.current.onStart());
    expect(location.hash).toBe('#/oneoff');
  });

  it('asks before added exercises are thrown away (#938)', async () => {
    trackHistory();
    const r = setup();
    await ready(r);
    history.pushState(null, '', '#/oneoff');
    add(r, 'Squat');
    history.pushState(null, '', '#/history');
    await act(() => new Promise(done => setTimeout(done, 80)));
    window.dispatchEvent(new HashChangeEvent('hashchange'));
    await waitFor(() => expect(r.result.current.guard.prompting).toBe(true));
  });
});
