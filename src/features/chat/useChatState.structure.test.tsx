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
const PROGRAM = 'athletes/sam/program.md';
const SPLIT = `# Program: Split

## Meta
- rotation: Pull A → Push A

## Sessions

### Pull A

| Exercise | Sets x Reps | Target RPE | Notes |
|---|---|---|---|
| Cable Curl | 2 x 10 | | |
| Pull-up | 3 x AMRAP | | |

### Push A

| Exercise | Sets x Reps | Target RPE | Notes |
|---|---|---|---|
| Chest Fly | 2 x 8–12 | | |
`;

// A change to the split asks first (#179); Apply checks the card against the file inside the write's own step.
function setup(script: ReturnType<typeof call>[]) {
  const fs = memoryFs({ [PROGRAM]: SPLIT });
  const runner = createCommandRunner(fs, {});
  const writes = createAgentWrites(runner, fs);
  const wrapper = ({ children }: { children: React.ReactNode }) => (
    <QueryClientProvider client={new QueryClient()}>{children}</QueryClientProvider>
  );
  const env = { writes, store: runner.store, context: () => CTX };
  const client = fakeClient([...script, say('Done.')]).client;
  const hook = renderHook(() => useChatState({ env, client, registry: createToolRegistry(AGENT_TOOLS) }), { wrapper });
  const card = () => {
    const found = hook.result.current.items.find(i => i.kind === 'proposal');
    return found?.kind === 'proposal' ? found : undefined;
  };
  return { ...hook, fs, card };
}

const ROTATION = { sessions: ['Push A', 'Pull A'] };
const SESSION = {
  session: 'Pull A',
  name: 'Pull A',
  exercises: [{ exercise: 'Cable Curl', sets: 2, reps: { min: 10, max: 10 } }],
};

describe('a change to the rotation the AI coach asks for', () => {
  it('pauses on a card with the rotation as the file has it, and writes nothing until Apply', async () => {
    const { result, fs, card } = setup([call([['set_rotation', ROTATION]])]);
    await act(() => result.current.send('Put Push A first'));
    expect(result.current.status).toBe('paused');
    expect(card()).toMatchObject({
      state: 'waiting',
      details: [{ kind: 'rotation', before: ['Pull A', 'Push A'], after: ['Push A', 'Pull A'] }],
    });
    expect(fs.files[PROGRAM]).toBe(SPLIT);
  });

  it('writes after Apply, and Cancel writes nothing', async () => {
    const applied = setup([call([['set_rotation', ROTATION]])]);
    await act(() => applied.result.current.send('Put Push A first'));
    await act(() => applied.result.current.resume(applied.card()!.proposal, 'apply'));
    expect(applied.fs.files[PROGRAM]).toContain('rotation: Push A → Pull A');
    expect(applied.result.current.items.find(i => i.kind === 'action')).toMatchObject({ tool: 'set_rotation' });

    const cancelled = setup([call([['set_rotation', ROTATION]])]);
    await act(() => cancelled.result.current.send('Put Push A first'));
    await act(() => cancelled.result.current.resume(cancelled.card()!.proposal, 'cancel'));
    expect(cancelled.fs.files[PROGRAM]).toBe(SPLIT);
  });

  it('does not apply over a rotation that changed: it refreshes the card, and the next Apply writes', async () => {
    const { result, fs, card } = setup([call([['set_rotation', ROTATION]])]);
    await act(() => result.current.send('Put Push A first'));
    const id = card()!.proposal;
    const moved = SPLIT.replace('Pull A → Push A', 'Push A → Pull A → Push A');
    fs.files[PROGRAM] = moved;
    await act(() => result.current.resume(id, 'apply'));
    expect(fs.files[PROGRAM]).toBe(moved);
    expect(result.current.status).toBe('paused');
    expect(card()).toMatchObject({
      state: 'waiting',
      changed: true,
      details: [{ kind: 'rotation', before: ['Push A', 'Pull A', 'Push A'] }],
    });
    await act(() => result.current.resume(id, 'apply'));
    expect(fs.files[PROGRAM]).toContain('rotation: Push A → Pull A\n');
    expect(result.current.items.find(i => i.kind === 'action')).toMatchObject({ tool: 'set_rotation' });
  });
});

describe('a session edit the AI coach asks for', () => {
  it('shows the session as the file has it, so a sets text it would rewrite is on the card', async () => {
    const { result, card } = setup([call([['upsert_session', SESSION]])]);
    await act(() => result.current.send('Drop the pull-up'));
    const details = card()?.details?.[0];
    expect(details).toMatchObject({
      kind: 'session',
      before: { name: 'Pull A', slots: [{ exercise: 'Cable Curl' }, { exercise: 'Pull-up', sets: '3 x AMRAP' }] },
    });
  });

  it('does not apply over a session that changed: it refreshes the card, and the next Apply writes', async () => {
    const { result, fs, card } = setup([call([['upsert_session', SESSION]])]);
    await act(() => result.current.send('Drop the pull-up'));
    const id = card()!.proposal;
    // The session moves on behind the card: the curl is now 4 x 12.
    const moved = SPLIT.replace('2 x 10', '4 x 12');
    fs.files[PROGRAM] = moved;
    await act(() => result.current.resume(id, 'apply'));
    expect(fs.files[PROGRAM]).toBe(moved);
    expect(card()).toMatchObject({
      state: 'waiting',
      changed: true,
      details: [{ kind: 'session', before: { slots: [{ sets: '4 x 12' }, { sets: '3 x AMRAP' }] } }],
    });
    await act(() => result.current.resume(id, 'apply'));
    expect(fs.files[PROGRAM]).not.toContain('AMRAP');
    expect(result.current.items.find(i => i.kind === 'action')).toMatchObject({ tool: 'upsert_session' });
  });
});
