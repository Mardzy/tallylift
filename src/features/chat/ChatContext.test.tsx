import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook } from '@testing-library/react';
import type * as React from 'react';
import { describe, expect, it } from 'vitest';
import { fakeClient, say } from '../../../lib/agent/fake-client';
import { createToolRegistry } from '../../../lib/agent/tools/registry';
import { createAgentWrites } from '../../../lib/agent/tools/write';
import { createCommandRunner } from '../../../lib/commands';
import { memoryFs } from '../../../lib/store/memory-fs';
import { ChatProvider, useChatContext } from './ChatContext';

const fs = memoryFs({});
const runner = createCommandRunner(fs, {});
const env = {
  writes: createAgentWrites(runner, fs),
  store: runner.store,
  context: () => ({ athlete: 'sam', units: 'metric' as const, today: '2026-12-12' }),
};

describe('ChatProvider', () => {
  it('gives each reader its slice of the conversation', async () => {
    const { client } = fakeClient([say('Hello.')]);
    const registry = createToolRegistry([]);
    const wrapper = ({ children }: { children: React.ReactNode }) => (
      <QueryClientProvider client={new QueryClient()}>
        <ChatProvider env={env} client={client} registry={registry}>
          {children}
        </ChatProvider>
      </QueryClientProvider>
    );
    const { result } = renderHook(() => ({ send: useChatContext(s => s.send), items: useChatContext(s => s.items) }), {
      wrapper,
    });
    await act(() => result.current.send('hi'));
    expect(result.current.items.map(i => i.kind)).toEqual(['user', 'answer']);
  });

  it('throws outside the provider', () => {
    expect(() => renderHook(() => useChatContext(s => s.status))).toThrow('<ChatProvider>');
  });
});
