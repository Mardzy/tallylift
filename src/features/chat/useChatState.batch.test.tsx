import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook } from '@testing-library/react';
import type * as React from 'react';
import { describe, expect, it } from 'vitest';
import { call, fakeClient, say } from '../../../lib/agent/fake-client';
import { AGENT_TOOLS, createToolRegistry } from '../../../lib/agent/tools/registry';
import { createAgentWrites, WRITE_CAP } from '../../../lib/agent/tools/write';
import { createCommandRunner, type CommandContext } from '../../../lib/commands';
import { memoryFs } from '../../../lib/store/memory-fs';
import { useChatState } from './useChatState';

const CTX: CommandContext = { athlete: 'sam', units: 'metric', today: '2026-12-08' };
const LOG = 'athletes/sam/log/2026-12-08.md';
const DAY = `---
date: 2026-12-08
session: Pull A
status: done
---

## Plan
- Cable Curl: 20 x 10, 15 x 10

## Actual
- Cable Curl: 20x10, 15x10
`;

// More than 20 writes in one message (#180): the first 20 apply, the rest wait on one card.
const LOG_SET = ['log_sets', { exercise: 'Cable Curl', sets: [{ load: 20, reps: 10 }] }] as const;
const EXTRA = 3;

function setup(script: ReturnType<typeof call>[]) {
  const fs = memoryFs({ [LOG]: DAY });
  const runner = createCommandRunner(fs, {});
  const writes = createAgentWrites(runner, fs);
  const wrapper = ({ children }: { children: React.ReactNode }) => (
    <QueryClientProvider client={new QueryClient()}>{children}</QueryClientProvider>
  );
  const env = { writes, store: runner.store, context: () => CTX };
  const client = fakeClient([...script, say('Done.')]).client;
  const hook = renderHook(() => useChatState({ env, client, registry: createToolRegistry(AGENT_TOOLS) }), { wrapper });
  return { ...hook, fs };
}

const sets = (fs: { files: Record<string, string> }) => (fs.files[LOG]?.match(/20x10/g) ?? []).length;
const card = (items: ReturnType<typeof setup>['result']['current']['items']) => {
  const found = items.find(i => i.kind === 'proposal');
  return found?.kind === 'proposal' ? found : undefined;
};
const calls = (count: number) => Array.from({ length: count }, () => [...LOG_SET] as [string, unknown]);

describe('writes past the 20-a-message limit', () => {
  it('applies the first 20, then pauses on one card holding the rest', async () => {
    const { result, fs } = setup([call(calls(WRITE_CAP + EXTRA))]);
    await act(() => result.current.send('log 20 for 10'));
    expect(result.current.status).toBe('paused');
    expect(result.current.items.filter(i => i.kind === 'action')).toHaveLength(WRITE_CAP);
    expect(card(result.current.items)).toMatchObject({ reason: 'write_cap', state: 'waiting' });
    expect(card(result.current.items)?.calls).toHaveLength(EXTRA);
    // The sample day already has one 20 × 10 set.
    expect(sets(fs)).toBe(1 + WRITE_CAP);
  });

  it('writes the rest on Apply, as one line with one Undo that takes them all back', async () => {
    const { result, fs } = setup([call(calls(WRITE_CAP + EXTRA))]);
    await act(() => result.current.send('log 20 for 10'));
    await act(() => result.current.resume(card(result.current.items)!.proposal, 'apply'));
    expect(sets(fs)).toBe(1 + WRITE_CAP + EXTRA);
    const line = result.current.items.filter(i => i.kind === 'action').at(-1);
    expect(line).toMatchObject({ tool: 'proposal', undone: false });
    await act(() => result.current.undo(line?.kind === 'action' ? (line.action ?? '') : ''));
    expect(sets(fs)).toBe(1 + WRITE_CAP);
  });

  it('writes none of the rest on Cancel', async () => {
    const { result, fs } = setup([call(calls(WRITE_CAP + EXTRA))]);
    await act(() => result.current.send('log 20 for 10'));
    await act(() => result.current.resume(card(result.current.items)!.proposal, 'cancel'));
    expect(sets(fs)).toBe(1 + WRITE_CAP);
    expect(card(result.current.items)).toMatchObject({ state: 'cancelled' });
  });

  it('does not delete a row that moved behind the card: it refreshes the card, and the next Apply writes', async () => {
    const del = ['delete_set', { date: '2026-12-08', exercise: 'Cable Curl', set: 2 }] as [string, unknown];
    const { result, fs } = setup([call([...calls(WRITE_CAP), del])]);
    await act(() => result.current.send('log 20 for 10 and delete set 2'));
    const id = card(result.current.items)!.proposal;
    const moved = fs.files[LOG]!.replace('15x10', '12x9');
    fs.files[LOG] = moved;
    await act(() => result.current.resume(id, 'apply'));
    expect(fs.files[LOG]).toBe(moved);
    expect(card(result.current.items)).toMatchObject({ state: 'waiting', changed: true });
    await act(() => result.current.resume(id, 'apply'));
    expect(fs.files[LOG]).not.toContain('12x9');
  });
});
