import Anthropic from '@anthropic-ai/sdk';
import { describe, expect, it } from 'vitest';
import { ChatClientError, createChatClient, ERROR_CODES, mapError } from './client.ts';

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
    await expect(client.send({ model: 'm', system: [], tools: [], messages: [] }, () => {})).rejects.toMatchObject({
      code: 'no_key',
    });
  });
});
