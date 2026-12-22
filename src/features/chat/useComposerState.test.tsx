import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook } from '@testing-library/react';
import type * as React from 'react';
import { beforeEach, describe, expect, it } from 'vitest';
import { fakeClient, say } from '../../../lib/agent/fake-client';
import { createToolRegistry } from '../../../lib/agent/tools/registry';
import { createAgentWrites } from '../../../lib/agent/tools/write';
import { createCommandRunner } from '../../../lib/commands';
import { memoryFs } from '../../../lib/store/memory-fs';
import { toCoachState, useCoachStore } from '../../shared/coach';
import { ChatProvider } from './ChatContext';
import { useComposerState } from './useComposerState';

const fs = memoryFs({});
const runner = createCommandRunner(fs, {});
const env = {
  writes: createAgentWrites(runner, fs),
  store: runner.store,
  context: () => ({ athlete: 'sam', units: 'metric' as const, today: '2026-12-12' }),
};

beforeEach(() => useCoachStore.setState({ ...toCoachState(null), returnTo: null }));

function setup() {
  const fake = fakeClient([say('Done.')]);
  const wrapper = ({ children }: { children: React.ReactNode }) => (
    <QueryClientProvider client={new QueryClient()}>
      <ChatProvider env={env} client={fake.client} registry={createToolRegistry([])}>
        {children}
      </ChatProvider>
    </QueryClientProvider>
  );
  return { ...renderHook(() => useComposerState(), { wrapper }), fake };
}

const typed = (text: string) => ({ value: text });

describe('useComposerState', () => {
  it('starts empty with Send disabled and the default model', () => {
    const { result } = setup();
    expect(result.current).toMatchObject({ draft: '', rows: 1, sendDisabled: true, working: false });
    expect(result.current.model).toBe('claude-opus-5-5');
  });

  it('enables Send once there is text and counts rows from the lines', () => {
    const { result } = setup();
    act(() => result.current.onChange(null, typed('a\nb')));
    expect(result.current).toMatchObject({ draft: 'a\nb', rows: 2, sendDisabled: false });
  });

  it('keeps Send disabled for spaces only', () => {
    const { result } = setup();
    act(() => result.current.onChange(null, typed('  \n ')));
    expect(result.current.sendDisabled).toBe(true);
  });

  it('sends the draft on the button press and clears it', async () => {
    const { result, fake } = setup();
    act(() => result.current.onChange(null, typed('50 for 10')));
    await act(async () => result.current.onPress());
    expect(fake.requests).toHaveLength(1);
    expect(result.current.draft).toBe('');
  });

  it('does nothing on a press with no text', async () => {
    const { result, fake } = setup();
    await act(async () => result.current.onPress());
    expect(fake.requests).toHaveLength(0);
  });

  it('follows the model setting', () => {
    const { result } = setup();
    act(() => {
      useCoachStore.setState({ model: 'claude-sonnet-5-5' });
    });
    expect(result.current.model).toBe('claude-sonnet-5-5');
  });
});
