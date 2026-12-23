import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook } from '@testing-library/react';
import type * as React from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { z } from 'zod';
import { ChatClientError, type ChatClient } from '../../../lib/agent/client';
import { call, fakeClient, say, type Scripted } from '../../../lib/agent/fake-client';
import { createToolRegistry } from '../../../lib/agent/tools/registry';
import { createAgentWrites, writeTool } from '../../../lib/agent/tools/write';
import { createCommandRunner, defineCommand, fail, ok, type CommandContext } from '../../../lib/commands';
import { memoryFs } from '../../../lib/store/memory-fs';
import { dataKeys } from '../../data/hooks';
import { toCoachState, useCoachStore } from '../../shared/coach';
import { useChatState } from './useChatState';

const DAY = '2026-12-12';
const LOG = `athletes/sam/log/${DAY}.md`;
const SET = { exercise: 'Bench Press', load: 80, reps: 8, date: DAY };
const SAMPLE_CTX: CommandContext = { athlete: 'sam', units: 'metric', today: DAY };

// Two small tools over the real store: a set (applies at once) and a profile note (waits for Apply).
const logSet = writeTool(
  defineCommand({
    name: 'log_set',
    input: z.strictObject({
      exercise: z.string().min(1),
      load: z.number(),
      reps: z.number().int(),
      date: z.iso.date(),
    }),
    run: async (store, ctx, input) => {
      await store.appendSet(ctx.athlete, input.date, input.exercise, String(input.load), String(input.reps));
      return ok({ date: input.date });
    },
  }),
  { tier: 'apply', description: 'Log one set.' },
);
const setNote = writeTool(
  defineCommand({
    name: 'set_note',
    input: z.strictObject({ text: z.string() }),
    run: async (store, ctx, input) => {
      await store.updateProfile(ctx.athlete, md => `${md ?? ''}\n${input.text}\n`);
      return ok(null);
    },
  }),
  { tier: 'confirm', description: 'Add a profile note.' },
);
const refuse = writeTool(
  defineCommand({ name: 'refuse', input: z.strictObject({}), run: async () => fail('not_found') }),
  { tier: 'confirm', description: 'Always fails.' },
);
const registry = createToolRegistry([logSet, setNote, refuse]);

function sampleWrites() {
  const fs = memoryFs({});
  const runner = createCommandRunner(fs, {});
  return { fs, runner, writes: createAgentWrites(runner, fs) };
}

beforeEach(() => {
  localStorage.clear();
  useCoachStore.setState({ ...toCoachState(null), keyStatus: 'ready', returnTo: null });
});

function setup(script: Scripted[] | ChatClient) {
  const { fs, runner, writes } = sampleWrites();
  const fake = Array.isArray(script) ? fakeClient(script) : null;
  const queryClient = new QueryClient();
  const invalidate = vi.spyOn(queryClient, 'invalidateQueries');
  const wrapper = ({ children }: { children: React.ReactNode }) => (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  );
  const env = { writes, store: runner.store, context: () => SAMPLE_CTX };
  const client = fake?.client ?? (script as ChatClient);
  const hook = renderHook(() => useChatState({ env, client, registry }), { wrapper });
  return { ...hook, fs, writes, invalidate, requests: fake?.requests ?? [], runner, wrapper, client };
}

/** A client that streams `text`, then waits until the turn is aborted. */
const hanging = (text: string): ChatClient => ({
  send: (_request, onText, signal) =>
    new Promise((_resolve, reject) => {
      if (signal?.aborted) return reject(new Error('aborted'));
      onText(text);
      signal?.addEventListener('abort', () => reject(new Error('aborted')));
    }),
});

describe('a text reply', () => {
  it('shows your message and grows one answer delta by delta', async () => {
    const deltas: ChatClient = {
      send: async (_r, onText) => {
        for (const d of ['Ben', 'ch ', 'is next.']) onText(d);
        return { content: [{ type: 'text', text: 'Bench is next.' }], stopReason: 'end_turn' };
      },
    };
    const { result } = setup(deltas);
    act(() => result.current.setDraft('what is next?'));
    await act(() => result.current.send('what is next?'));
    expect(result.current.items).toMatchObject([
      { kind: 'user', text: 'what is next?' },
      { kind: 'answer', text: 'Bench is next.' },
    ]);
    expect(result.current.status).toBe('idle');
    expect(result.current.draft).toBe('');
  });

  it('ignores a blank message', async () => {
    const { result, requests } = setup([]);
    await act(() => result.current.send('   '));
    expect(result.current.items).toEqual([]);
    expect(requests).toHaveLength(0);
  });
});

describe('a write', () => {
  it('adds an action item and invalidates the data queries of its files', async () => {
    const { result, invalidate, fs } = setup([call([['log_set', SET]]), say('Logged.')]);
    await act(() => result.current.send('80 for 8'));
    expect(fs.files[LOG]).toContain('80');
    const action = result.current.items.find(i => i.kind === 'action');
    expect(action).toMatchObject({ tool: 'log_set', files: [LOG], undone: false });
    expect(invalidate).toHaveBeenCalledWith({ queryKey: dataKeys.all });
    expect(result.current.items.at(-1)).toMatchObject({ kind: 'answer', text: 'Logged.' });
  });

  it('shows a failed call as a failed item with its code', async () => {
    const { result } = setup([call([['log_set', { exercise: 'Bench Press' }]]), say('Sorry.')]);
    await act(() => result.current.send('x'));
    expect(result.current.items.find(i => i.kind === 'failed')).toMatchObject({ tool: 'log_set' });
  });
});

describe('stop', () => {
  it('keeps the text so far and ends working', async () => {
    const { result } = setup(hanging('Looking at your'));
    let sending!: Promise<void>;
    act(() => {
      sending = result.current.send('hi');
    });
    expect(result.current.status).toBe('working');
    await vi.waitFor(() => expect(result.current.items.some(i => i.kind === 'answer')).toBe(true));
    await act(async () => {
      result.current.stop();
      await sending;
    });
    expect(result.current.status).toBe('idle');
    expect(result.current.items).toMatchObject([
      { kind: 'user', text: 'hi' },
      { kind: 'answer', text: 'Looking at your' },
    ]);
  });

  it('keeps the actions already shown', async () => {
    let calls = 0;
    const client: ChatClient = {
      send: (request, onText, signal) => {
        if (calls++ === 0) return Promise.resolve(call([['log_set', SET]]));
        return hanging('Now').send(request, onText, signal);
      },
    };
    const { result } = setup(client);
    let sending!: Promise<void>;
    act(() => {
      sending = result.current.send('80 for 8');
    });
    await vi.waitFor(() => expect(result.current.items.some(i => i.kind === 'answer')).toBe(true));
    await act(async () => {
      result.current.stop();
      await sending;
    });
    expect(result.current.items.map(i => i.kind)).toEqual(['user', 'action', 'answer']);
    expect(result.current.status).toBe('idle');
  });
});

describe('a paused turn', () => {
  const pause = [call([['set_note', { text: 'knee' }]]), say('Done.')];

  it('waits with its proposal, and Apply continues', async () => {
    const { result, writes, fs } = setup([...pause]);
    await act(() => result.current.send('add a note'));
    expect(result.current.status).toBe('paused');
    const item = result.current.items.find(i => i.kind === 'proposal');
    expect(item).toMatchObject({ state: 'waiting', reason: 'confirm_tier' });
    const id = item?.kind === 'proposal' ? item.proposal : '';
    expect(writes.proposal(id)).toBeDefined();
    await act(() => result.current.resume(id, 'apply'));
    expect(result.current.status).toBe('idle');
    expect(result.current.items.find(i => i.kind === 'proposal')).toMatchObject({ state: 'applied' });
    expect(fs.files['athletes/sam/profile.md']).toContain('knee');
  });

  it('keeps what the card held after Cancel, so the Cancelled line can still say it', async () => {
    const { result } = setup([...pause]);
    await act(() => result.current.send('add a note'));
    const item = result.current.items.find(i => i.kind === 'proposal');
    expect(item?.kind === 'proposal' && item.calls).toEqual([{ tool: 'set_note', input: { text: 'knee' } }]);
    await act(() => result.current.resume(item?.kind === 'proposal' ? item.proposal : '', 'cancel'));
    const after = result.current.items.find(i => i.kind === 'proposal');
    expect(after).toMatchObject({ state: 'cancelled', calls: [{ tool: 'set_note' }] });
  });

  it('puts focus in the composer after Apply or Cancel, as the pressed button is gone', async () => {
    const { result } = setup([...pause]);
    const field = document.createElement('textarea');
    document.body.append(field);
    result.current.composerRef.current = field;
    await act(() => result.current.send('add a note'));
    const item = result.current.items.find(i => i.kind === 'proposal');
    await act(() => result.current.resume(item?.kind === 'proposal' ? item.proposal : '', 'cancel'));
    expect(document.activeElement).toBe(field);
    field.remove();
  });

  it('marks the card failed when Apply does not go through, with the notice after it', async () => {
    const { result } = setup([call([['refuse', {}]]), say('Sorry.')]);
    await act(() => result.current.send('do it'));
    const item = result.current.items.find(i => i.kind === 'proposal');
    await act(() => result.current.resume(item?.kind === 'proposal' ? item.proposal : '', 'apply'));
    expect(result.current.items.find(i => i.kind === 'proposal')).toMatchObject({ state: 'failed' });
    expect(result.current.items.some(i => i.kind === 'failed' && i.tool === 'proposal')).toBe(true);
    expect(result.current.status).toBe('idle');
  });

  it('passes a cancel on and drops the proposal', async () => {
    const { result, writes } = setup([...pause]);
    await act(() => result.current.send('add a note'));
    const item = result.current.items.find(i => i.kind === 'proposal');
    const id = item?.kind === 'proposal' ? item.proposal : '';
    await act(() => result.current.resume(id, 'cancel'));
    expect(writes.proposal(id)).toBeUndefined();
    expect(result.current.items.find(i => i.kind === 'proposal')).toMatchObject({ state: 'cancelled' });
    expect(result.current.status).toBe('idle');
  });
});

describe('errors', () => {
  it.each([
    ['bad_key', new ChatClientError('bad_key')],
    ['offline', new ChatClientError('offline')],
    ['overloaded', new ChatClientError('overloaded')],
    ['too_long', new ChatClientError('too_long')],
    ['unknown', new ChatClientError('unknown')],
  ])('%s becomes an error item', async (code, error) => {
    const { result } = setup([error]);
    await act(() => result.current.send('hi'));
    expect(result.current.items.at(-1)).toEqual({ key: expect.any(String), kind: 'error', code });
    expect(result.current.status).toBe('idle');
  });

  it('keeps retryAfter for rate_limited', async () => {
    const { result } = setup([new ChatClientError('rate_limited', 30)]);
    await act(() => result.current.send('hi'));
    expect(result.current.items.at(-1)).toMatchObject({ kind: 'error', code: 'rate_limited', retryAfter: 30 });
  });

  it('refused is an error item', async () => {
    const { result } = setup([say('', 'refusal')]);
    await act(() => result.current.send('hi'));
    expect(result.current.items.at(-1)).toMatchObject({ kind: 'error', code: 'refused' });
  });

  it('step_limit is an item', async () => {
    const { result } = setup(Array.from({ length: 12 }, (_, i) => call([['made_up', {}]], i + 1)));
    await act(() => result.current.send('loop'));
    expect(result.current.items.at(-1)).toMatchObject({ kind: 'stepLimit' });
  });

  it('a client that throws a plain error becomes unknown', async () => {
    const { result } = setup([new Error('boom')]);
    await act(() => result.current.send('hi'));
    expect(result.current.items.at(-1)).toMatchObject({ kind: 'error', code: 'unknown' });
  });
});

describe('newConversation', () => {
  it('clears the items and starts the loop afresh', async () => {
    const { result, requests } = setup([say('One.'), say('Two.')]);
    await act(() => result.current.send('first'));
    act(() => result.current.newConversation());
    expect(result.current.items).toEqual([]);
    expect(result.current.status).toBe('idle');
    await act(() => result.current.send('second'));
    expect(requests[1]?.messages).toHaveLength(1);
  });
});

describe('undo', () => {
  const logged = async () => {
    const hook = setup([call([['log_set', SET]]), say('Logged.')]);
    await act(() => hook.result.current.send('80 for 8'));
    const action = hook.result.current.items.find(i => i.kind === 'action');
    return { ...hook, id: action?.kind === 'action' ? (action.action ?? '') : '' };
  };

  it('reverts the write, marks the item and invalidates', async () => {
    const { result, fs, id, invalidate } = await logged();
    invalidate.mockClear();
    await act(() => result.current.undo(id));
    expect(result.current.items.find(i => i.kind === 'action')).toMatchObject({ undone: true });
    expect(fs.files[LOG] ?? '').not.toContain('80');
    expect(invalidate).toHaveBeenCalled();
  });

  it('ignores an unknown id, without throwing', async () => {
    const { result } = await logged();
    await act(() => result.current.undo('nope'));
    expect(result.current.items.find(i => i.kind === 'action')).toMatchObject({ undone: false });
  });

  it('keeps Undone when a double tap makes a second undo find the action gone', async () => {
    const { result, id } = await logged();
    await act(() => result.current.undo(id));
    await act(() => result.current.undo(id));
    const line = result.current.items.find(i => i.kind === 'action');
    expect(line).toMatchObject({ undone: true });
    expect(line).not.toHaveProperty('already');
  });

  it('shows nothing in a new conversation when an undo fails after it started', async () => {
    const { result, fs, id } = await logged();
    fs.files[LOG] = `${fs.files[LOG] ?? ''}\nchanged elsewhere\n`;
    let undoing!: Promise<void>;
    act(() => {
      undoing = result.current.undo(id);
      result.current.newConversation();
    });
    await act(() => undoing);
    expect(result.current.items).toEqual([]);
  });

  it('marks a crashed undo as failed, not stale, and stays undoable', async () => {
    const { result, writes, id } = await logged();
    vi.spyOn(writes, 'undo').mockRejectedValueOnce(new Error('boom'));
    await act(() => result.current.undo(id));
    expect(result.current.items.find(i => i.kind === 'action')).toMatchObject({ undone: false, undoError: 'failed' });
  });

  it('marks a crashed undo as failed, not stale, and stays undoable', async () => {
    const { result, writes, id } = await logged();
    vi.spyOn(writes, 'undo').mockRejectedValueOnce(new Error('boom'));
    await act(() => result.current.undo(id));
    expect(result.current.items.find(i => i.kind === 'action')).toMatchObject({ undone: false, undoError: 'failed' });
  });

  it('says stale when the file changed since, and stays undoable', async () => {
    const { result, fs, id } = await logged();
    fs.files[LOG] = `${fs.files[LOG] ?? ''}\nchanged elsewhere\n`;
    await act(() => result.current.undo(id));
    expect(result.current.items.find(i => i.kind === 'action')).toMatchObject({ undone: false, undoError: 'stale' });
    expect(result.current.items.some(i => i.kind === 'failed')).toBe(false);
  });
});

describe('sending while paused', () => {
  it('cancels the proposals still waiting', async () => {
    const { result, writes } = setup([call([['set_note', { text: 'knee' }]]), say('Fine.')]);
    await act(() => result.current.send('add a note'));
    const item = result.current.items.find(i => i.kind === 'proposal');
    const id = item?.kind === 'proposal' ? item.proposal : '';
    await act(() => result.current.send('never mind'));
    expect(result.current.items.map(i => i.kind === 'proposal' && i.state)).toContain('cancelled');
    expect(result.current.items.some(i => i.kind === 'proposal' && i.state === 'waiting')).toBe(false);
    expect(writes.proposal(id)).toBeUndefined();
  });
});

describe('a new conversation while a turn is running', () => {
  it('ignores what the old turn reports afterwards', async () => {
    let release!: () => void;
    const slow: ChatClient = {
      send: (_r, onText) =>
        new Promise(resolve => {
          release = () => {
            onText('late text');
            resolve({ content: [{ type: 'text', text: 'late text' }], stopReason: 'end_turn' });
          };
        }),
    };
    const { result } = setup(slow);
    let sending!: Promise<void>;
    act(() => {
      sending = result.current.send('hi');
    });
    await vi.waitFor(() => expect(release).toBeTypeOf('function'));
    act(() => result.current.newConversation());
    await act(async () => {
      release();
      await sending;
    });
    expect(result.current.items).toEqual([]);
    expect(result.current.status).toBe('idle');
  });
});

describe('re-rendering with a new env object', () => {
  it('keeps the conversation, so the model still has its history', async () => {
    const { writes, runner, wrapper } = setup([]);
    const fake = fakeClient([say('One.'), say('Two.')]);
    const { result, rerender } = renderHook(
      () =>
        useChatState({
          env: { writes, store: runner.store, context: () => SAMPLE_CTX },
          client: fake.client,
          registry,
        }),
      { wrapper },
    );
    await act(() => result.current.send('first'));
    rerender();
    await act(() => result.current.send('second'));
    expect(fake.requests[1]?.messages).toHaveLength(3);
    expect(result.current.items.map(i => i.kind)).toEqual(['user', 'answer', 'user', 'answer']);
  });

  it('starts a new conversation when the data folder changes', async () => {
    const first = sampleWrites();
    const second = sampleWrites();
    const fake = fakeClient([say('One.')]);
    const { wrapper } = setup([]);
    const { result, rerender } = renderHook(
      ({ w }) =>
        useChatState({
          env: { writes: w.writes, store: w.runner.store, context: () => SAMPLE_CTX },
          client: fake.client,
          registry,
        }),
      { wrapper, initialProps: { w: first } },
    );
    await act(() => result.current.send('first'));
    expect(result.current.items).toHaveLength(2);
    rerender({ w: second });
    expect(result.current.items).toEqual([]);
  });
});

describe('runningTool', () => {
  /** A chat whose `create_split` call stays open until `release()`. */
  function held() {
    let release: () => void = () => undefined;
    const gate = new Promise<void>(resolve => (release = resolve));
    const slow = writeTool(
      defineCommand({
        name: 'create_split',
        input: z.strictObject({}),
        run: async () => {
          await gate;
          return ok(null);
        },
      }),
      { tier: 'apply', description: 'Takes a while.' },
    );
    const { fs, runner } = sampleWrites();
    const { client } = fakeClient([call([['create_split', {}]]), say('Done.'), say('Next.')]);
    const env = { writes: createAgentWrites(runner, fs), store: runner.store, context: () => SAMPLE_CTX };
    const wrapper = ({ children }: { children: React.ReactNode }) => (
      <QueryClientProvider client={new QueryClient()}>{children}</QueryClientProvider>
    );
    const { result } = renderHook(() => useChatState({ env, client, registry: createToolRegistry([slow]) }), {
      wrapper,
    });
    return { result, release };
  }

  it('names the tool while it runs and clears once the turn ends', async () => {
    const { result, release } = held();
    expect(result.current.runningTool).toBeNull();
    let sent: Promise<void> = Promise.resolve();
    act(() => {
      sent = result.current.send('build me a split');
    });
    await vi.waitFor(() => expect(result.current.runningTool).toBe('create_split'));
    await act(async () => {
      release();
      await sent;
    });
    expect(result.current.runningTool).toBeNull();
    expect(result.current.status).toBe('idle');
  });

  it('a new conversation mid-tool clears the name, and the next turn does not show it', async () => {
    const { result, release } = held();
    let sent: Promise<void> = Promise.resolve();
    act(() => {
      sent = result.current.send('build me a split');
    });
    await vi.waitFor(() => expect(result.current.runningTool).toBe('create_split'));
    act(() => result.current.newConversation());
    expect(result.current.runningTool).toBeNull();
    await act(async () => {
      release();
      await sent;
    });
    expect(result.current.runningTool).toBeNull();
    expect(result.current.status).toBe('idle');
  });
});
