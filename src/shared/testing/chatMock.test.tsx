import { afterEach, describe, expect, it, vi } from 'vitest';
import { SECRET_KEYS } from '../secrets/secretStore';
import { COACH_KEY } from '../coach/useCoachStore';
import { COACH_KEY_SLOT, COACH_SETTINGS_SLOT, installChatMock, type CannedReply } from './chatMock';

const URL = 'https://api.anthropic.com/v1/messages';
const post = (body: object, signal?: AbortSignal) =>
  fetch(URL, { method: 'POST', body: JSON.stringify(body), ...(signal ? { signal } : {}) });

let uninstall: (() => void) | undefined;
afterEach(() => uninstall?.());
const install = (replies: CannedReply[]) => (uninstall = installChatMock(replies));

describe('storage slots', () => {
  it('match the ones the app reads', () => {
    expect(COACH_SETTINGS_SLOT).toBe(COACH_KEY);
    expect(COACH_KEY_SLOT).toBe(`tallylift.secret.${SECRET_KEYS.anthropicKey}`);
  });
});

describe('installChatMock', () => {
  it('streams the next reply, text then a tool call, and keeps the request', async () => {
    install([{ text: 'Logged it.', tools: [['log_set', { reps: 8 }]] }]);
    const res = await post({ model: 'm', messages: [] });
    const text = await res.text();
    expect(text).toContain('"text":"Logged i"');
    expect(text).toContain('"name":"log_set"');
    expect(text).toContain('"stop_reason":"tool_use"');
    expect((window as unknown as { __chatRequests: unknown[] }).__chatRequests).toEqual([{ model: 'm', messages: [] }]);
  });

  it('answers an error status with its retry-after, and fails offline', async () => {
    install([{ status: 429, retryAfter: 7 }, { offline: true }]);
    const res = await post({});
    expect(res.status).toBe(429);
    expect(res.headers.get('retry-after')).toBe('7');
    await expect(post({})).rejects.toThrow(TypeError);
  });

  it('errors when the script is spent, and stalls until the app aborts', async () => {
    install([{ text: 'Thinking', stall: true }]);
    const abort = new AbortController();
    const reader = (await post({}, abort.signal)).body!.getReader();
    await reader.read();
    abort.abort();
    await expect(reader.read().then(() => reader.read())).rejects.toThrow();
    await expect(post({})).rejects.toThrow('ran out of replies');
  });

  it('leaves other requests to the real fetch, and puts it back when removed', async () => {
    const real = vi.fn(async () => new Response('ok'));
    const before = window.fetch;
    window.fetch = real;
    const undo = installChatMock([]);
    expect(await (await fetch('https://example.test/')).text()).toBe('ok');
    undo();
    expect(window.fetch).toBe(real);
    window.fetch = before;
  });
});
