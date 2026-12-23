import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook } from '@testing-library/react';
import type * as React from 'react';
import { describe, expect, it } from 'vitest';
import { call, fakeClient, say } from '../../../lib/agent/fake-client';
import { AGENT_TOOLS, createToolRegistry } from '../../../lib/agent/tools/registry';
import { createAgentWrites } from '../../../lib/agent/tools/write';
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

// A delete asks first (#177): the card is filled with what would go before the turn shows it as paused.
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

const DELETE = { date: '2026-12-08', exercise: 'Cable Curl', set: 2 };

describe('a delete the AI coach asks for', () => {
  it('pauses on a card that holds the set that would go, and writes nothing until Delete', async () => {
    const { result, fs } = setup([call([['delete_set', DELETE]])]);
    const before = fs.files[LOG];
    await act(() => result.current.send('delete the second curl set'));
    expect(result.current.status).toBe('paused');
    expect(result.current.items.find(i => i.kind === 'proposal')).toMatchObject({
      state: 'waiting',
      calls: [{ tool: 'delete_set', input: DELETE }],
      details: [{ kind: 'set', exercise: 'Cable Curl', set: { load: 15, unit: 'kg', reps: 10 } }],
    });
    expect(fs.files[LOG]).toBe(before);
  });

  it('writes after Delete, and Cancel writes nothing', async () => {
    const applied = setup([call([['delete_set', DELETE]])]);
    const before = applied.fs.files[LOG];
    await act(() => applied.result.current.send('delete it'));
    const card = applied.result.current.items.find(i => i.kind === 'proposal');
    const id = card?.kind === 'proposal' ? card.proposal : '';
    await act(() => applied.result.current.resume(id, 'apply'));
    expect(applied.result.current.items.find(i => i.kind === 'action')).toMatchObject({ tool: 'delete_set' });
    expect(applied.fs.files[LOG]).not.toBe(before);

    const cancelled = setup([call([['delete_set', DELETE]])]);
    await act(() => cancelled.result.current.send('delete it'));
    const other = cancelled.result.current.items.find(i => i.kind === 'proposal');
    await act(() => cancelled.result.current.resume(other?.kind === 'proposal' ? other.proposal : '', 'cancel'));
    expect(cancelled.fs.files[LOG]).toBe(before);
  });

  it('does not delete a different row than the card showed: it refreshes the card, and the next Delete applies', async () => {
    const { result, fs } = setup([call([['delete_set', DELETE]])]);
    await act(() => result.current.send('delete the second curl set'));
    const card = result.current.items.find(i => i.kind === 'proposal');
    const id = card?.kind === 'proposal' ? card.proposal : '';
    // The log moves on while the card is open: set 2 is now 12 x 9, not the 15 x 10 the card showed.
    const moved = DAY.replace('15x10', '12x9');
    fs.files[LOG] = moved;
    await act(() => result.current.resume(id, 'apply'));
    expect(fs.files[LOG]).toBe(moved);
    expect(result.current.status).toBe('paused');
    expect(result.current.items.find(i => i.kind === 'proposal')).toMatchObject({
      state: 'waiting',
      changed: true,
      details: [{ kind: 'set', exercise: 'Cable Curl', set: { load: 12, unit: 'kg', reps: 9 } }],
    });
    await act(() => result.current.resume(id, 'apply'));
    expect(fs.files[LOG]).not.toContain('12x9');
    expect(result.current.items.find(i => i.kind === 'action')).toMatchObject({ tool: 'delete_set' });
  });
});
