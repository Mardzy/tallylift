import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, cleanup, renderHook, waitFor } from '@testing-library/react';
import type * as React from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createFsStore, type WritableStore } from '../../../../lib/store/fs-store';
import { memoryFs } from '../../../../lib/store/memory-fs';
import type { DictationApi } from '../../../shared/dictation';
import { useSettingsStore } from '../../../shared/settings';
import { useVoiceState } from './useVoiceState';

const LOG = 'athletes/sam/log/2026-12-11.md';
const fs = () =>
  memoryFs({
    '.coach.json': '{"default_athlete":"sam"}',
    'athletes/sam/log/2026-12-11.md':
      '---\ndate: 2026-12-11\nsession: Push\nstatus: planned\n---\n\n## Plan\n- Bench: 80 x 8, 80 x 8\n',
  });

let files: ReturnType<typeof fs>;
let store: WritableStore;
let spoken: string[];
let hear: string;

const done = () => Promise.resolve();
const speakApi = { speak: async (text: string) => void spoken.push(text), stop: done };
const dictationApi: DictationApi = {
  available: async () => true,
  start: async () => hear,
  stop: done,
  cancel: done,
};

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'], now: new Date('2026-12-11T18:00:00') });
  useSettingsStore.setState({ units: 'metric' });
  files = fs();
  store = createFsStore(files, {});
  spoken = [];
});
afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

async function open() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const wrapper = ({ children }: { children: React.ReactNode }) => (
    <QueryClientProvider client={client}>{children}</QueryClientProvider>
  );
  const view = renderHook((api: DictationApi) => useVoiceState({ store, dictationApi: api, speakApi }), {
    wrapper,
    initialProps: dictationApi,
  });
  await waitFor(() => expect(spoken).toContain('Bench, set 1: 80 kilos for 8.'));
  return view;
}

async function say(view: Awaited<ReturnType<typeof open>>, words: string) {
  hear = words;
  const before = spoken.length;
  act(() => view.result.current.press());
  await waitFor(() => expect(spoken.length).toBeGreaterThan(before));
  return spoken.at(-1);
}

const file = async () => files.files[LOG];

describe('useVoiceState', () => {
  it('logs a set, reads the next one, and undoes it', async () => {
    const view = await open();
    expect(await say(view, '80 for 7')).toBe('Logged 80 kilos for 7. Bench, set 2: 80 kilos for 8.');
    expect(await file()).toContain('- Bench: 80x7');
    expect(await say(view, 'undo')).toBe('Removed the last set. Bench, set 1: 80 kilos for 8.');
    expect(await file()).not.toContain('80x7');
  });

  it('loads again on coming back, with queries that stay fresh, as the app’s do', async () => {
    // The app's client never refetches on its own (src/app/queryClient.ts).
    const client = new QueryClient({ defaultOptions: { queries: { staleTime: Infinity, retry: false } } });
    const wrapper = ({ children }: { children: React.ReactNode }) => (
      <QueryClientProvider client={client}>{children}</QueryClientProvider>
    );
    const visit = () => renderHook(() => useVoiceState({ store, dictationApi, speakApi }), { wrapper });
    const first = visit();
    await waitFor(() => expect(first.result.current.loading).toBe(false));
    first.unmount();
    const second = visit();
    await waitFor(() => expect(second.result.current.loading).toBe(false));
    expect(second.result.current.said).toBe('Bench, set 1: 80 kilos for 8.');
  });

  it('drops the listening error once a set is confirmed', async () => {
    const view = await open();
    await say(view, '1800 for 8');
    const silent: DictationApi = { ...dictationApi, start: () => Promise.reject('ERR_NO_SPEECH') };
    view.rerender(silent);
    act(() => view.result.current.press());
    await waitFor(() => expect(view.result.current.problem).not.toBe(''));
    act(() => view.result.current.yes());
    await waitFor(() => expect(view.result.current.said).toContain('Logged 1800 kilos'));
    expect(view.result.current.problem).toBe('');
  });

  it('writes nothing for words it does not understand', async () => {
    const view = await open();
    const before = await file();
    expect(await say(view, '80 to 8')).toBe('Say it with "for", as in "10 for 8".');
    expect(await file()).toBe(before);
  });

  it('asks before saving a very high weight, and saves it on yes', async () => {
    const view = await open();
    expect(await say(view, '1800 for 8')).toBe('1800 kilos for 8. Did you mean that? Say yes or no.');
    expect(await file()).not.toContain('1800');
    expect(view.result.current.asking).toBe(true);
    await say(view, 'yes');
    expect(await file()).toContain('- Bench: 1800x8');
  });

  it('fills in the weight that is due when only reps are said, in pounds too', async () => {
    useSettingsStore.setState({ units: 'imperial' });
    const client = new QueryClient();
    const view = renderHook(() => useVoiceState({ store, dictationApi, speakApi }), {
      wrapper: ({ children }: { children: React.ReactNode }) => (
        <QueryClientProvider client={client}>{children}</QueryClientProvider>
      ),
    });
    await waitFor(() => expect(spoken).toContain('Bench, set 1: 176.4 pounds for 8.'));
    await say(view, '6 reps');
    expect(await file()).toContain('- Bench: 80x6');
  });
});
