import Anthropic from '@anthropic-ai/sdk';
import { createServer, type Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { afterEach, describe, expect, it } from 'vitest';
import { checkApiKey, ChatClientError, createChatClient, ERROR_CODES, mapError } from './client.ts';

const err = (status: number, message = 'x', headers: Record<string, string> = {}) =>
  Anthropic.APIError.generate(status, { type: 'error', error: { type: 'x', message } }, message, new Headers(headers));

/** An error event in the middle of a stream: a plain APIError with no status, as the SDK throws it. */
const streamErr = (type: string | undefined) =>
  new Anthropic.APIError(
    undefined,
    { type: 'error', error: { type, message: 'x' } },
    undefined,
    new Headers(),
    type as never,
  );

describe('mapError', () => {
  it.each([
    ['401 → bad_key', err(401), 'bad_key'],
    ['403 → bad_key', err(403), 'bad_key'],
    ['402 → no_credit', err(402), 'no_credit'],
    ['400 credit balance → no_credit', err(400, 'Your credit balance is too low'), 'no_credit'],
    ['400 prompt too long → too_long', err(400, 'prompt is too long: 250000 tokens'), 'too_long'],
    ['413 → too_long', err(413), 'too_long'],
    ['400 other → unknown', err(400, 'bad field'), 'unknown'],
    ['429 → rate_limited', err(429), 'rate_limited'],
    ['529 → overloaded', err(529), 'overloaded'],
    ['503 → overloaded', err(503), 'overloaded'],
    ['504 → overloaded', err(504), 'overloaded'],
    ['408 → offline', err(408), 'offline'],
    ['500 → unknown', err(500), 'unknown'],
    ['stream overloaded_error → overloaded', streamErr('overloaded_error'), 'overloaded'],
    ['stream rate_limit_error → rate_limited', streamErr('rate_limit_error'), 'rate_limited'],
    ['stream authentication_error → bad_key', streamErr('authentication_error'), 'bad_key'],
    ['stream with an unknown type → unknown', streamErr('weird_error'), 'unknown'],
    ['stream with no type → unknown', streamErr(undefined), 'unknown'],
    ['no network → offline', new Anthropic.APIConnectionError({ message: 'fetch failed' }), 'offline'],
    ['timeout → offline', new Anthropic.APIConnectionTimeoutError(), 'offline'],
    ['anything else → unknown', new TypeError('boom'), 'unknown'],
  ])('%s', (_name, error, code) => {
    expect(mapError(error).code).toBe(code);
    expect(ERROR_CODES).toContain(code);
  });

  it('carries retry-after seconds on a 429', () => {
    expect(mapError(err(429, 'x', { 'retry-after': '12' })).retryAfter).toBe(12);
    expect(mapError(err(429)).retryAfter).toBeUndefined();
  });

  it('keeps a code it already has', () => {
    const own = new ChatClientError('no_key');
    expect(mapError(own)).toBe(own);
  });

  it('never puts the SDK message (which could echo the request) in the error', () => {
    expect(mapError(err(401, 'invalid x-api-key sk-ant-secret')).message).toBe('bad_key');
  });
});

describe('createChatClient', () => {
  it.each([null, undefined, '', '   '])('fails with no_key for %j without calling anything', async key => {
    const client = createChatClient({ apiKey: key });
    await expect(
      client.send({ model: 'm', system: [], tools: [], messages: [] }, () => undefined),
    ).rejects.toMatchObject({
      code: 'no_key',
    });
  });
});

describe('the cost of a request', () => {
  let server: Server | undefined;
  afterEach(() => void server?.close());

  const usage = { input_tokens: 1_000_000, output_tokens: 1 };
  const message = { id: 'm', type: 'message', role: 'assistant', content: [], model: 'claude-opus-5-5', usage };
  const start = { type: 'message_start', message: { ...message, stop_reason: null, stop_sequence: null } };
  const delta = { type: 'message_delta', delta: { stop_reason: 'end_turn' }, usage: { output_tokens: 1_000_000 } };

  /** A local Messages API that streams these events. */
  async function stream(events: { type: string }[], failToSave = false) {
    server = createServer((_req, res) => {
      res.writeHead(200, { 'content-type': 'text/event-stream' });
      res.end(events.map(e => `event: ${e.type}\ndata: ${JSON.stringify(e)}\n\n`).join(''));
    });
    await new Promise<void>(done => server!.listen(0, '127.0.0.1', done));
    const spent: number[] = [];
    const baseURL = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
    const onSpend = (usd: number) => {
      spent.push(usd);
      if (failToSave) throw new Error('storage is full');
    };
    const client = createChatClient({ apiKey: 'sk-ant-x', baseURL, onSpend });
    const request = { model: 'claude-opus-5-5', system: [], tools: [], messages: [] };
    return { spent, send: () => client.send(request, () => undefined) };
  }

  it('is reported once for a finished reply', async () => {
    const { spent, send } = await stream([start, delta, { type: 'message_stop' }]);
    await send();
    expect(spent).toEqual([24]);
  });

  it('does not fail the reply, or count it twice, when saving it throws', async () => {
    const { spent, send } = await stream([start, delta, { type: 'message_stop' }], true);
    await expect(send()).resolves.toMatchObject({ stopReason: 'end_turn' });
    expect(spent).toHaveLength(1);
  });

  it('is reported for what arrived when the reply breaks off', async () => {
    const error = { type: 'error', error: { type: 'overloaded_error', message: 'x' } };
    const { spent, send } = await stream([start, error]);
    await expect(send()).rejects.toMatchObject({ code: 'overloaded' });
    expect(spent).toHaveLength(1);
    expect(spent[0]).toBeCloseTo(4, 3);
  });
});

describe('checkApiKey', () => {
  let server: Server | undefined;
  afterEach(() => void server?.close());

  /** A local stand-in for api.anthropic.com that answers every request with `status`, and records what it was asked. */
  async function serve(status: number): Promise<{ baseURL: string; seen: { url: string; key: unknown }[] }> {
    const seen: { url: string; key: unknown }[] = [];
    server = createServer((req, res) => {
      seen.push({ url: req.url ?? '', key: String(req.headers['x-api-key'] ?? req.headers.authorization) });
      res.writeHead(status, { 'content-type': 'application/json' });
      res.end(
        status === 200
          ? JSON.stringify({ data: [], has_more: false, first_id: null, last_id: null })
          : JSON.stringify({ type: 'error', error: { type: 'authentication_error', message: 'nope' } }),
      );
    });
    await new Promise<void>(done => server!.listen(0, '127.0.0.1', done));
    return { baseURL: `http://127.0.0.1:${(server.address() as AddressInfo).port}`, seen };
  }

  it('rejects without bad_key or offline when the signal is already aborted', async () => {
    const { baseURL, seen } = await serve(200);
    const controller = new AbortController();
    controller.abort();
    const failure = await checkApiKey({ apiKey: 'sk-ant-good', baseURL }, controller.signal).catch((e: unknown) => e);
    expect(failure).toBeInstanceOf(ChatClientError);
    expect((failure as ChatClientError).code).toBe('unknown');
    expect(seen).toHaveLength(0);
  });

  it('asks for one model and resolves when the key is accepted', async () => {
    const { baseURL, seen } = await serve(200);
    await expect(checkApiKey({ apiKey: ' sk-ant-good ', baseURL })).resolves.toBeUndefined();
    expect(seen).toHaveLength(1);
    expect(seen[0]!.url).toContain('/v1/models');
    expect(seen[0]!.url).toContain('limit=1');
    expect(seen[0]!.key).toContain('sk-ant-good');
    expect(seen[0]!.key).not.toMatch(/\s\s|\s$/); // trimmed
  });

  it('rejects a refused key with bad_key, once, with no retry', async () => {
    const { baseURL, seen } = await serve(401);
    await expect(checkApiKey({ apiKey: 'sk-ant-bad', baseURL })).rejects.toMatchObject({ code: 'bad_key' });
    expect(seen).toHaveLength(1);
  });

  it('rejects with offline when nothing answers', async () => {
    const { baseURL } = await serve(200);
    server!.close();
    await expect(checkApiKey({ apiKey: 'sk-ant-x', baseURL })).rejects.toMatchObject({ code: 'offline' });
  });

  it('rejects a blank key with no_key, without a call', async () => {
    await expect(checkApiKey({ apiKey: '  ' })).rejects.toMatchObject({ code: 'no_key' });
  });

  it('never puts the key in the error', async () => {
    const { baseURL } = await serve(401);
    const error = await checkApiKey({ apiKey: 'sk-ant-secret', baseURL }).catch((e: unknown) => e);
    expect(JSON.stringify([String(error), (error as Error).message])).not.toContain('sk-ant-secret');
  });
});
