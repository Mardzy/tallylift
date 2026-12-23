import { QueryClient } from '@tanstack/react-query';
import { act, renderHook } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { call, fakeClient, say, type Scripted } from '../../../lib/agent/fake-client';
import type { AgentLoop } from '../../../lib/agent/loop';
import { getToday } from '../../../lib/agent/tools/read';
import { createToolRegistry, type AgentTool } from '../../../lib/agent/tools/registry';
import { createAgentWrites } from '../../../lib/agent/tools/write';
import { createCommandRunner } from '../../../lib/commands';
import { memoryFs } from '../../../lib/store/memory-fs';
import type { ChatItem } from './items';
import { useChatLoop } from './useChatLoop';

const fs = memoryFs({});
const runner = createCommandRunner(fs, {});
const options = {
  env: {
    writes: createAgentWrites(runner, fs),
    store: runner.store,
    context: () => ({ athlete: 'sam', units: 'metric' as const, today: '2026-12-12' }),
  },
  registry: createToolRegistry([]),
};

function setup(generation = 0, script: Scripted[] = [say('Hi there.')], tools: AgentTool[] = []) {
  const items: ChatItem[] = [];
  const setRunningTool = vi.fn();
  const setItems = vi.fn((update: ChatItem[] | ((list: ChatItem[]) => ChatItem[])) => {
    const next = typeof update === 'function' ? update(items) : update;
    items.splice(0, items.length, ...next);
  });
  const { client } = fakeClient(script);
  const loopRef: { current: AgentLoop | null } = { current: null };
  const generationRef = { current: generation };
  const { result } = renderHook(() =>
    useChatLoop({
      latest: { current: { ...options, client, registry: createToolRegistry(tools) } },
      generation: generationRef,
      loopRef,
      setItems,
      setRunningTool,
      nextKey: () => 'k1',
      queryClient: new QueryClient(),
    }),
  );
  return { getLoop: result.current, items, loopRef, generationRef, setRunningTool };
}

describe('useChatLoop', () => {
  it('makes the loop once and turns its events into transcript items', async () => {
    const { getLoop, items, loopRef } = setup();
    const loop = getLoop();
    expect(getLoop()).toBe(loop);
    expect(loopRef.current).toBe(loop);
    await act(async () => void (await loop.send('hello')));
    expect(items).toEqual([{ key: 'k1', kind: 'answer', text: 'Hi there.' }]);
  });

  it('reports the running tool without adding a transcript item', async () => {
    const { getLoop, items, setRunningTool } = setup(0, [call([['get_today', {}]]), say('Hi.')], [getToday]);
    await act(async () => void (await getLoop().send('hello')));
    expect(setRunningTool.mock.calls).toEqual([['get_today'], [null]]);
    expect(items).toEqual([{ key: 'k1', kind: 'answer', text: 'Hi.' }]);
  });

  it('ignores the running tool of an older conversation', async () => {
    const { getLoop, generationRef, setRunningTool } = setup(0, [call([['get_today', {}]]), say('Hi.')], [getToday]);
    const loop = getLoop();
    generationRef.current++;
    await act(async () => void (await loop.send('hello')));
    expect(setRunningTool).not.toHaveBeenCalled();
  });

  it('ignores what an older conversation still reports', async () => {
    const { getLoop, items, generationRef } = setup();
    const loop = getLoop();
    generationRef.current++;
    await act(async () => void (await loop.send('hello')));
    expect(items).toEqual([]);
  });
});
