import { describe, expect, it } from 'vitest';
import { z } from 'zod';
import { defineCommand, fail } from '../commands/index.ts';
import { SAMPLE_CTX } from '../commands/test-helpers.ts';
import { ChatClientError, DEFAULT_MODEL } from './client.ts';
import { call, fakeClient, say, type Scripted } from './fake-client.ts';
import { createAgentLoop, MAX_STEPS, type LoopEvent } from './loop.ts';
import { exerciseHistory, getToday } from './tools/read.ts';
import { createToolRegistry } from './tools/registry.ts';
import { logSet, removeSplit, sampleWrites, TEST_TOOLS } from './tools/test-tools.ts';
import { writeTool } from './tools/write.ts';

const DAY = '2026-12-12';
const LOG = `athletes/sam/log/${DAY}.md`;
const SET = { exercise: 'Bench Press', load: 80, reps: 8, date: DAY };

function setup(script: Scripted[], tools = [getToday, ...TEST_TOOLS]) {
  const { fs, runner, writes } = sampleWrites();
  const { client, requests } = fakeClient(script);
  const events: LoopEvent[] = [];
  const loop = createAgentLoop({
    client,
    registry: createToolRegistry(tools),
    writes,
    store: runner.store,
    context: () => SAMPLE_CTX,
    onEvent: e => events.push(e),
  });
  return { fs, writes, loop, requests, events };
}

/** The tool_result blocks of the user message that follows the Nth model call (0-based). */
const resultsAfter = (requests: { messages: { role: string; content: unknown }[] }[], turn: number) => {
  const last = requests[turn]?.messages.at(-1);
  return (last?.content as { tool_use_id: string; content: string; is_error?: boolean }[]).map(b => ({
    ...b,
    content: JSON.parse(b.content) as Record<string, unknown>,
  }));
};

describe('tool calls', () => {
  it('runs a read tool and sends its result back', async () => {
    const { loop, requests, events } = setup([call([['get_today', {}]]), say('Bench is next.')]);
    expect(await loop.send('what is next?')).toEqual({ status: 'done' });
    expect(requests).toHaveLength(2);
    const [result] = resultsAfter(requests, 1);
    expect(result).toMatchObject({ tool_use_id: 't1', content: { status: 'read' } });
    expect(events).toContainEqual({ type: 'text', delta: 'Bench is next.' });
  });

  it('names each tool as it starts and clears the name when the calls are done', async () => {
    const { loop, events } = setup([
      call([
        ['get_today', {}],
        ['log_set', SET],
      ]),
      say('Done.'),
    ]);
    await loop.send('go');
    const tools = events.filter(e => e.type === 'tool');
    expect(tools).toEqual([
      { type: 'tool', tool: 'get_today' },
      { type: 'tool', tool: 'log_set' },
      { type: 'tool', tool: null },
    ]);
    expect(events.indexOf(tools[2]!)).toBeGreaterThan(events.findIndex(e => e.type === 'action'));
  });

  it('clears the tool name before pausing on a proposal, and after a failed call', async () => {
    const paused = setup([call([['remove_split', { file: 'ppl.md' }]])]);
    expect((await paused.loop.send('drop it')).status).toBe('paused');
    expect(paused.events.filter(e => e.type === 'tool').at(-1)).toEqual({ type: 'tool', tool: null });
    const failed = setup([call([['nope', {}]]), say('Sorry.')]);
    await failed.loop.send('go');
    const names = failed.events.filter(e => e.type === 'tool');
    expect(names.at(-1)).toEqual({ type: 'tool', tool: null });
  });

  it('runs an apply write, reports its action, and sends the result back', async () => {
    const { loop, fs, requests, events } = setup([call([['log_set', SET]]), say('Logged.')]);
    expect(await loop.send('80 for 8')).toEqual({ status: 'done' });
    expect(fs.files[LOG]).toContain('80');
    const action = events.find(e => e.type === 'action');
    expect(action).toMatchObject({ tool: 'log_set', action: expect.any(String), files: [LOG] });
    // The transcript's line is built from the command's result: the event carries the same `value` Claude is sent.
    expect(action).toHaveProperty('value');
    const sent = resultsAfter(requests, 1)[0]?.content as { value: unknown };
    expect((action as { value: unknown }).value).toEqual(sent.value);
    expect(resultsAfter(requests, 1)[0]?.content).toMatchObject({ status: 'applied', files: [LOG] });
  });

  it('answers an unknown tool and bad input with failure codes, not exceptions', async () => {
    const { loop, requests } = setup([
      call([
        ['made_up', {}],
        ['log_set', { exercise: 'Bench Press' }],
      ]),
      say('Sorry.'),
    ]);
    await loop.send('x');
    const results = resultsAfter(requests, 1);
    expect(results[0]).toMatchObject({ is_error: true, content: { status: 'failed', code: 'not_found' } });
    expect(results[1]).toMatchObject({ is_error: true, content: { status: 'failed', code: 'invalid_input' } });
  });

  it('answers every call of a reply in one message, in order', async () => {
    const { loop, requests } = setup([
      call([
        ['get_today', {}],
        ['log_set', SET],
        ['remove_split', { file: 'nothing.md' }],
      ]),
      say('Done.'),
    ]);
    const paused = await loop.send('80 for 8');
    expect(paused).toEqual({ status: 'paused', proposals: ['p1'] });
    expect(requests).toHaveLength(1); // nothing is sent while a call waits
    expect(await loop.resume('p1', 'apply')).toEqual({ status: 'done' });
    const results = resultsAfter(requests, 1);
    expect(results.map(r => r.tool_use_id)).toEqual(['t1', 't2', 't3']);
    expect(results.map(r => r.content.status)).toEqual(['read', 'applied', 'failed']);
    expect(requests[1]?.messages.filter(m => m.role === 'user')).toHaveLength(2); // the question, one answer
  });
});

describe('confirm pause', () => {
  const removeCall = () => call([['remove_split', { file: 'ppl.md' }]]);
  const firstSplit = () => setup([removeCall(), say('Gone.')]);

  it('pauses on a confirm write and tells the screen which card', async () => {
    const { loop, events } = firstSplit();
    expect(await loop.send('delete my split')).toEqual({ status: 'paused', proposals: ['p1'] });
    expect(events).toContainEqual({ type: 'proposal', id: 'p1', reason: 'confirm_tier' });
  });

  it('resume with cancel sends cancelled and continues', async () => {
    const { loop, requests, writes } = firstSplit();
    await loop.send('delete my split');
    expect(await loop.resume('p1', 'cancel')).toEqual({ status: 'done' });
    expect(resultsAfter(requests, 1)[0]?.content).toEqual({ status: 'cancelled' });
    expect(writes.proposal('p1')).toBeUndefined();
  });

  it('resume with apply runs the call and sends its result', async () => {
    const { loop, requests } = setup([call([['remove_split', { file: 'missing.md' }]]), say('No such split.')]);
    await loop.send('delete it');
    await loop.resume('p1', 'apply');
    expect(resultsAfter(requests, 1)[0]?.content).toMatchObject({ status: 'failed', code: 'not_found' });
  });

  it('a guard that says the card changed stops the apply inside the write step: nothing runs, the card still waits', async () => {
    const { loop, requests, writes, events } = firstSplit();
    await loop.send('delete my split');
    const order: string[] = [];
    const changed = async () => {
      order.push('guard');
      return false;
    };
    expect(await loop.resume('p1', 'apply', undefined, changed)).toEqual({ status: 'paused', proposals: ['p1'] });
    expect(order).toEqual(['guard']);
    expect(events.some(e => e.type === 'action' || e.type === 'failed')).toBe(false);
    expect(writes.proposal('p1')).toBeDefined();
    expect(requests).toHaveLength(1);
    // Tapping Apply again with a guard that now holds runs it.
    expect(await loop.resume('p1', 'apply', undefined, async () => true)).toEqual({ status: 'done' });
    expect(events.some(e => e.type === 'action' || e.type === 'failed')).toBe(true);
    expect(writes.proposal('p1')).toBeUndefined();
  });

  it('the person typing again cancels what still waits', async () => {
    const { loop, requests, writes } = setup([removeCall(), say('Ok.')]);
    await loop.send('delete my split');
    await loop.send('never mind');
    expect(writes.proposal('p1')).toBeUndefined();
    const last = requests[1]?.messages.at(-1)?.content as { type: string }[];
    expect(last.map(b => b.type)).toEqual(['tool_result', 'text']);
  });

  it('ignores a resume for a proposal it is not waiting on', async () => {
    const { loop } = setup([]);
    expect(await loop.resume('p9', 'apply')).toEqual({ status: 'done' });
  });

  it('waits for every proposal of a reply before it continues', async () => {
    const { loop, requests } = setup([
      call([
        ['remove_split', { file: 'a.md' }],
        ['remove_split', { file: 'b.md' }],
      ]),
      say('Ok.'),
    ]);
    expect(await loop.send('delete both')).toEqual({ status: 'paused', proposals: ['p1', 'p2'] });
    expect(await loop.resume('p1', 'cancel')).toEqual({ status: 'paused', proposals: ['p2'] });
    expect(requests).toHaveLength(1);
    expect(await loop.resume('p2', 'cancel')).toEqual({ status: 'done' });
    expect(resultsAfter(requests, 1)).toHaveLength(2);
  });

  it('keeps the typed-number check across a resume: numbers the person never typed wait for Apply', async () => {
    const { loop, events } = setup([call([['log_set', { ...SET, load: 82.5 }]]), say('Ok.')]);
    expect(await loop.send('80 for 8')).toEqual({ status: 'paused', proposals: ['p1'] });
    expect(events).toContainEqual({ type: 'proposal', id: 'p1', reason: 'untyped_numbers' });
  });

  it('reports each call’s result as the value of the applied proposal’s action', async () => {
    const { loop, events } = setup([call([['log_set', { ...SET, load: 82.5 }]]), say('Ok.')]);
    await loop.send('80 for 8');
    await loop.resume('p1', 'apply');
    const action = events.find(e => e.type === 'action' && e.tool === 'proposal');
    expect(action).toMatchObject({ input: 'p1', value: [expect.anything()] });
  });
});

describe('a failed Apply', () => {
  /** A confirm tool that writes the profile, lets a screen change it, then fails: its write can't be taken back. */
  const flaky = (between: () => void) =>
    writeTool(
      defineCommand({
        name: 'flaky',
        input: z.strictObject({}),
        run: async (store, ctx) => {
          await store.updateProfile(ctx.athlete, md => `${md ?? ''}\nhalf done\n`);
          between();
          return fail('refused_format');
        },
      }),
      { tier: 'confirm', description: 'Test only.' },
    );

  it('drops the card after partial_write, so the same call can not run twice', async () => {
    let edit: () => void = () => undefined;
    const { loop, requests, writes, fs, events } = setup(
      [call([['flaky', {}]]), say('Check profile.md.')],
      [flaky(() => edit())],
    );
    edit = () => {
      fs.files['athletes/sam/profile.md'] += '\nedited elsewhere';
    };
    await loop.send('do it');
    await loop.resume('p1', 'apply');
    expect(resultsAfter(requests, 1)[0]?.content).toMatchObject({
      status: 'failed',
      code: 'partial_write',
      detail: { path: 'athletes/sam/profile.md' },
    });
    expect(writes.proposal('p1')).toBeUndefined();
    expect(events).toContainEqual({ type: 'failed', tool: 'proposal', code: 'partial_write' });
    expect(await loop.resume('p1', 'apply')).toEqual({ status: 'done' }); // nothing left to apply
  });

  it('drops the card on any failure and tells Claude the code', async () => {
    const { loop, requests, writes } = setup([call([['flaky', {}]]), say('Sorry.')], [flaky(() => undefined)]);
    await loop.send('do it');
    await loop.resume('p1', 'apply');
    expect(resultsAfter(requests, 1)[0]?.content).toMatchObject({ status: 'failed', code: 'refused_format' });
    expect(writes.proposal('p1')).toBeUndefined();
  });
});

describe('caching and the model call', () => {
  it('sends the same tools and system prompt every turn, with today after the cached part', async () => {
    const { loop, requests } = setup([say('One.'), call([['get_today', {}]]), say('Two.')]);
    await loop.send('hi');
    await loop.send('again');
    const [first, second, third] = requests;
    const prefix = (r: typeof first) => JSON.stringify({ tools: r?.tools, system: r?.system[0] });
    expect(prefix(second)).toBe(prefix(first));
    expect(prefix(third)).toBe(prefix(first));
    expect(first?.system[0]?.cache_control).toEqual({ type: 'ephemeral' });
    expect(first?.system[1]?.cache_control).toBeUndefined();
    expect(first?.system[1]?.text).toContain(`Today is ${DAY}`);
    expect(first?.model).toBe(DEFAULT_MODEL);
  });

  it('keeps the conversation between messages, and reset forgets it', async () => {
    const { loop, requests } = setup([say('One.'), say('Two.'), say('Three.')]);
    await loop.send('hi');
    await loop.send('again');
    expect(requests[1]?.messages).toHaveLength(3);
    loop.reset();
    await loop.send('fresh');
    expect(requests[2]?.messages).toHaveLength(1);
  });

  it('sends back the assistant content untouched, thinking blocks included', async () => {
    const thinking = { type: 'thinking', thinking: 'hm', signature: 'sig' };
    const reply = { content: [thinking, ...call([['get_today', {}]]).content], stopReason: 'tool_use' };
    const { loop, requests } = setup([reply, say('Ok.')]);
    await loop.send('x');
    expect(requests[1]?.messages[1]).toEqual({ role: 'assistant', content: reply.content });
  });
});

describe('ending', () => {
  it('maps client errors to codes, with retryAfter', async () => {
    const { loop } = setup([new ChatClientError('rate_limited', 7), new ChatClientError('bad_key'), new Error('x')]);
    expect(await loop.send('a')).toEqual({ status: 'error', code: 'rate_limited', retryAfter: 7 });
    expect(await loop.send('b')).toEqual({ status: 'error', code: 'bad_key' });
    expect(await loop.send('c')).toEqual({ status: 'error', code: 'unknown' });
  });

  it('returns refused for a refusal and too_long for a cut-off reply', async () => {
    const { loop } = setup([say('', 'refusal'), say('', 'model_context_window_exceeded')]);
    expect(await loop.send('a')).toEqual({ status: 'error', code: 'refused' });
    expect(await loop.send('b')).toEqual({ status: 'error', code: 'too_long' });
  });

  it('stops when Claude keeps calling tools', async () => {
    const script = Array.from({ length: MAX_STEPS + 1 }, () => call([['get_today', {}]]));
    const { loop, requests } = setup(script);
    expect(await loop.send('x')).toEqual({ status: 'step_limit' });
    expect(requests).toHaveLength(MAX_STEPS);
  });

  it('stops quietly when aborted', async () => {
    const abort = new AbortController();
    abort.abort();
    const { loop } = setup([say('never')]);
    expect(await loop.send('x', abort.signal)).toEqual({ status: 'stopped' });
  });
});

it('uses the test tool set the other suites use', () => {
  expect(logSet.definition.strict).toBe(true);
  expect(removeSplit.tier).toBe('confirm');
});

describe('failures shown to the person', () => {
  const finds = (candidates: string[], code: 'not_found' | 'stale' = 'not_found') =>
    writeTool(
      defineCommand({
        name: 'find',
        input: z.strictObject({}),
        run: async () => fail(code, { candidates }),
      }),
      { tier: 'apply', description: 'Test only.' },
    );

  it('reports a failed write with its detail, so the screen can offer the candidates', async () => {
    const { loop, events } = setup([call([['find', {}]]), say('ok')], [finds(['Incline Press'])]);
    await loop.send('go');
    expect(events).toContainEqual({
      type: 'failed',
      tool: 'find',
      code: 'not_found',
      detail: { candidates: ['Incline Press'] },
    });
  });

  it('reports a failed read marked as a read and without its detail, which is for Claude only', async () => {
    const { loop, events, requests } = setup(
      [call([['exercise_history', { exercise: 'zzz' }]]), say('ok')],
      [exerciseHistory],
    );
    await loop.send('go');
    const failed = events.find(e => e.type === 'failed');
    expect(failed).toMatchObject({ tool: 'exercise_history', code: 'not_found', read: true });
    expect(failed).not.toHaveProperty('detail');
    // Claude still gets the detail in the tool result.
    expect(resultsAfter(requests, 1)[0]?.content).toMatchObject({ status: 'failed', code: 'not_found' });
  });
});

describe('retry', () => {
  it('asks again after an error without adding the message a second time', async () => {
    const { loop, requests } = setup([new ChatClientError('overloaded'), say('Logged.')]);
    expect(await loop.send('80 for 8')).toEqual({ status: 'error', code: 'overloaded' });
    expect(await loop.retry()).toEqual({ status: 'done' });
    expect(requests).toHaveLength(2);
    expect(requests[1]?.messages).toEqual(requests[0]?.messages);
    expect(requests[1]?.messages).toHaveLength(1);
  });

  it('after a write was applied, asks again from the tool result instead of repeating the request', async () => {
    const { loop, requests, fs } = setup([call([['log_set', SET]]), new ChatClientError('overloaded'), say('Done.')]);
    expect(await loop.send('80 for 8')).toEqual({ status: 'error', code: 'overloaded' });
    expect(await loop.retry()).toEqual({ status: 'done' });
    const texts = requests[2]?.messages.flatMap(m =>
      Array.isArray(m.content) ? m.content.filter(b => b.type === 'text').map(b => String(b.text)) : [],
    );
    expect(texts).toEqual(['80 for 8']);
    expect((fs.files[LOG] ?? '').match(/Bench Press/g)).toHaveLength(1);
  });

  it('does nothing when the conversation does not end with the person’s turn', async () => {
    const { loop, requests } = setup([say('Hi.')]);
    await loop.send('hello');
    expect(await loop.retry()).toEqual({ status: 'done' });
    expect(requests).toHaveLength(1);
  });
});
