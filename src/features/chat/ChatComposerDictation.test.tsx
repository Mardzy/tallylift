import { FluentProvider, webLightTheme } from '@fluentui/react-components';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { fakeClient } from '../../../lib/agent/fake-client';
import { createToolRegistry } from '../../../lib/agent/tools/registry';
import { createAgentWrites } from '../../../lib/agent/tools/write';
import { createCommandRunner } from '../../../lib/commands';
import { memoryFs } from '../../../lib/store/memory-fs';
import { toCoachState, useCoachStore } from '../../shared/coach';
import { setSettings } from '../../shared/settings';
import { ChatComposer } from './ChatComposer';
import type { DictationApi } from '../../shared/dictation';
import { ChatProvider } from './ChatContext';

const fs = memoryFs({});
const runner = createCommandRunner(fs, {});
const env = {
  writes: createAgentWrites(runner, fs),
  store: runner.store,
  context: () => ({ athlete: 'sam', units: 'metric' as const, today: '2026-12-12' }),
};

beforeEach(() => {
  setSettings({ leftHanded: false, theme: 'light' });
  useCoachStore.setState({ ...toCoachState(null), keyStatus: 'ready', returnTo: null });
});
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

function mic() {
  let partial: (text: string) => void = () => undefined;
  let finish: (text: string) => void = () => undefined;
  let fail: (code: string) => void = () => undefined;
  const api: DictationApi = {
    available: async () => true,
    start: onPartial => {
      partial = onPartial;
      return new Promise<string>((resolve, reject) => {
        finish = resolve;
        fail = reject;
      });
    },
    stop: vi.fn(async () => undefined),
    cancel: vi.fn(async () => undefined),
  };
  return { api, say: (t: string) => partial(t), finish: (t: string) => finish(t), fail: (c: string) => fail(c) };
}

async function setup(api: DictationApi) {
  render(
    <FluentProvider theme={webLightTheme}>
      <QueryClientProvider client={new QueryClient()}>
        <ChatProvider env={env} client={fakeClient([]).client} registry={createToolRegistry([])}>
          <ChatComposer dictationApi={api} />
        </ChatProvider>
      </QueryClientProvider>
    </FluentProvider>,
  );
  await act(async () => undefined);
  return screen.getByRole('textbox', { name: 'Message the AI coach' }) as HTMLTextAreaElement;
}

describe('ChatComposer dictation (#133)', () => {
  it('has no mic where the phone has no recogniser, and keeps the keyboard hint', async () => {
    await setup({ ...mic().api, available: async () => false });
    expect(screen.queryByRole('button', { name: 'Dictate' })).toBeNull();
    expect(screen.getByRole('status').textContent).toContain("dictate with your keyboard's mic");
  });

  it('shows the words as they come after what was typed, and does not send them', async () => {
    const m = mic();
    const field = await setup(m.api);
    fireEvent.change(field, { target: { value: 'bench' } });
    fireEvent.click(screen.getByRole('button', { name: 'Dictate' }));
    expect(screen.getByRole('button', { name: 'Stop dictating' })).toBeTruthy();
    expect(field.readOnly).toBe(true);
    expect((screen.getByRole('button', { name: 'Send' }) as HTMLButtonElement).disabled).toBe(true);
    expect(screen.getByRole('status').textContent).toContain('Listening');
    act(() => m.say('80 for'));
    expect(field.value).toBe('bench 80 for');
    await act(async () => m.finish('80 for 8'));
    expect(field.value).toBe('bench 80 for 8');
    expect(document.activeElement).toBe(field);
    expect(screen.getByRole('button', { name: 'Dictate' })).toBeTruthy();
    expect(field.readOnly).toBe(false);
  });

  it('the second tap asks to stop', async () => {
    const m = mic();
    await setup(m.api);
    fireEvent.click(screen.getByRole('button', { name: 'Dictate' }));
    fireEvent.click(screen.getByRole('button', { name: 'Stop dictating' }));
    expect(m.api.stop).toHaveBeenCalledOnce();
  });

  it('says why nothing was heard, in words', async () => {
    const m = mic();
    const field = await setup(m.api);
    fireEvent.click(screen.getByRole('button', { name: 'Dictate' }));
    await act(async () => m.fail('ERR_PERMISSION_DENIED'));
    expect(screen.getByRole('status').textContent).toContain('microphone is off');
    expect(field.value).toBe('');
  });
});
