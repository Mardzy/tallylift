import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, cleanup, renderHook, waitFor } from '@testing-library/react';
import type * as React from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import exercises from '../../../exercises.json';
import { EMPTY_PROFILE, parseProfile, serializeProfile } from '../../../lib/profile';
import { createFsStore, type WritableStore } from '../../../lib/store/fs-store';
import { memoryFs } from '../../../lib/store/memory-fs';
import type { ExerciseNames } from '../../../lib/types';
import { setSettings } from '../../shared/settings';
import { useProfileState } from './useProfileState';

const toast = vi.hoisted(() => ({ showToast: vi.fn() }));
vi.mock('../../toast', () => toast);

const PROFILE = serializeProfile({
  ...EMPTY_PROFILE,
  weights: [
    { date: '2026-12-01', kg: 80 },
    { date: '2026-12-08', kg: 79.5 },
  ],
  measurements: [{ date: '2026-12-01', waist: 86 }],
});

let store: WritableStore;

beforeEach(() => {
  store = createFsStore(
    memoryFs({ '.coach.json': JSON.stringify({ default_athlete: 'paul' }), 'athletes/paul/profile.md': PROFILE }),
    exercises as ExerciseNames,
  );
  setSettings({ units: 'metric', leftHanded: false });
  toast.showToast.mockClear();
});
afterEach(cleanup);

function setup() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const wrapper = ({ children }: { children: React.ReactNode }) => (
    <QueryClientProvider client={client}>{children}</QueryClientProvider>
  );
  return renderHook(() => useProfileState({ store }), { wrapper });
}

const saved = async () => parseProfile(await store.readProfileMd('paul'));

describe('useProfileState', () => {
  it('loads the profile, shown in the Units setting', async () => {
    const { result } = setup();
    expect(result.current.status).toBe('loading');
    await waitFor(() => expect(result.current.status).toBe('ready'));
    expect(result.current.view?.weights.map(w => w.value)).toEqual(['79.5 kg', '80 kg']);
    act(() => setSettings({ units: 'imperial' }));
    expect(result.current.view?.weights[0]?.value).toBe('175.3 lb');
  });

  it('says so when the file cannot be read', async () => {
    store.readProfileMd = () => Promise.reject(new Error('disk gone'));
    const { result } = setup();
    await waitFor(() => expect(result.current.status).toBe('failed'));
    expect(result.current.loadError).toBe("Couldn't read your data: disk gone");
  });

  it('asks first, and cancelling deletes nothing', async () => {
    const { result } = setup();
    await waitFor(() => expect(result.current.status).toBe('ready'));
    act(() => result.current.askDelete('weight', '2026-12-08'));
    expect(result.current.pending).toEqual({ kind: 'weight', date: '2026-12-08' });
    act(() => result.current.cancelDelete());
    expect(result.current.pending).toBeNull();
    expect((await saved()).weights).toHaveLength(2);
  });

  it('deletes a bodyweight entry, and Undo puts it back', async () => {
    const { result } = setup();
    await waitFor(() => expect(result.current.status).toBe('ready'));
    act(() => result.current.askDelete('weight', '2026-12-08'));
    act(() => result.current.confirmDelete());
    await waitFor(() => expect(toast.showToast).toHaveBeenCalled());
    expect((await saved()).weights.map(w => w.date)).toEqual(['2026-12-01']);
    await waitFor(() => expect(result.current.view?.weights).toHaveLength(1));
    const [text, action] = toast.showToast.mock.calls[0]!;
    expect(text).toBe("Deleted Dec. 8 '26");
    await act(async () => void (await action.run()));
    expect((await saved()).weights.map(w => w.date)).toEqual(['2026-12-08', '2026-12-01']);
  });

  it('deletes a measurement entry, and Undo puts it back', async () => {
    const { result } = setup();
    await waitFor(() => expect(result.current.status).toBe('ready'));
    act(() => result.current.askDelete('measurement', '2026-12-01'));
    act(() => result.current.confirmDelete());
    await waitFor(() => expect(toast.showToast).toHaveBeenCalled());
    expect((await saved()).measurements).toEqual([]);
    expect(toast.showToast.mock.calls[0]![0]).toBe("Deleted measurements Dec. 1 '26");
    await act(async () => void (await toast.showToast.mock.calls[0]![1].run()));
    expect((await saved()).measurements).toEqual([{ date: '2026-12-01', waist: 86 }]);
  });

  it('keeps the entry and says why when the write fails', async () => {
    const { result } = setup();
    await waitFor(() => expect(result.current.status).toBe('ready'));
    store.updateProfile = () => Promise.reject(new Error('read-only'));
    act(() => result.current.askDelete('weight', '2026-12-01'));
    act(() => result.current.confirmDelete());
    await waitFor(() => expect(result.current.failure).toBe('Not deleted: read-only'));
    expect(toast.showToast).not.toHaveBeenCalled();
  });

  it('mirrors in left-handed mode', async () => {
    setSettings({ leftHanded: true });
    const { result } = setup();
    expect(result.current.mirrored).toBe(true);
  });
});
