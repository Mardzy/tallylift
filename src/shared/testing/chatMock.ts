// A mocked Claude for the AI coach (#174, #405): `api.anthropic.com` never sees a request, no key is real. The e2e tests
// (`e2e/chat-mock.ts`) and the screen stories (`.storybook/scene/withChatMock.tsx`) install the same stand-in for `fetch`,
// so there is one copy of the reply script and the stream.

export interface CannedReply {
  /** Streamed first, a few characters at a time. */
  text?: string;
  /** Tool calls after the text, as `[name, input]`. The reply then ends with `tool_use`, and the app sends the results. */
  tools?: [name: string, input: unknown][];
  /** Stream `text`, then wait until the app aborts (Stop) instead of finishing. */
  stall?: boolean;
  /** Answer with this HTTP status and an Anthropic error body instead of a message. */
  status?: number;
  /** With `status`: the `retry-after` header, in seconds. */
  retryAfter?: number;
  /** Fail like a device with no network. */
  offline?: boolean;
  /** How the reply ends instead of `end_turn` (`refusal`, `model_context_window_exceeded`). */
  stopReason?: string;
}

/** The body of a request the app sent to the mock, parsed. */
export interface ChatRequest {
  model: string;
  messages: { role: string; content: unknown }[];
}

/** Where the coach's persisted settings live (`COACH_KEY`) and the secret slot of its key (`SECRET_KEYS.anthropicKey`). */
export const COACH_SETTINGS_SLOT = 'tallylift.coach';
export const COACH_KEY_SLOT = 'tallylift.secret.tallylift.anthropic-key';
/** The settings of a person who saw About and chose a model, and the key the mock accepts (never real). */
export const MOCK_COACH_SETTINGS = JSON.stringify({ state: { model: 'claude-opus-5-5', aboutSeen: true }, version: 1 });
export const MOCK_COACH_KEY = 'sk-ant-e2e-secret-x7Qa';

/** What `installChatMock` leaves on `window`: the requests made so far, and the replies not yet used. */
export interface ChatMockWindow {
  __chatRequests: ChatRequest[];
  __chatScript: CannedReply[];
}

/* eslint-disable max-lines-per-function, tallylift/state-in-state-hooks -- test plumbing: `installChatMock` runs inside a page, so it stands alone: one function, with its own awaits */
/**
 * Replace `window.fetch` so each `POST /v1/messages` gets the next canned reply, streamed the way the API streams, and
 * the request body is kept in `window.__chatRequests`. Other requests go to the real `fetch`. A reply that `stall`s
 * streams its text and then waits for the app's abort, which `page.route` can't do (it answers all at once).
 *
 * Self-contained on purpose: Playwright's `page.addInitScript` serialises this function into the page, so it uses
 * nothing from this module. It keeps its place in the script if it runs again (a reload), and returns a function that
 * puts the real `fetch` back and forgets the script and the requests.
 */
export function installChatMock(replies: CannedReply[]): () => void {
  const w = window as unknown as ChatMockWindow;
  w.__chatRequests ??= [];
  w.__chatScript ??= replies;
  const real = window.fetch;
  const bound = real.bind(window);
  const event = (type: string, data: object) => `event: ${type}\ndata: ${JSON.stringify({ type, ...data })}\n\n`;
  const wait = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));
  window.fetch = async (input, init) => {
    const url = typeof input === 'string' ? input : input instanceof URL ? input.href : input.url;
    if (!url.startsWith('https://api.anthropic.com/v1/messages')) return bound(input, init);
    w.__chatRequests.push(JSON.parse(String(init?.body ?? '{}')) as ChatRequest);
    const reply = w.__chatScript.shift();
    if (!reply) throw new Error('the chat mock ran out of replies');
    if (reply.offline) throw new TypeError('Failed to fetch');
    if (reply.status) {
      return new Response(JSON.stringify({ type: 'error', error: { type: 'api_error', message: 'mock' } }), {
        status: reply.status,
        headers: {
          'content-type': 'application/json',
          ...(reply.retryAfter ? { 'retry-after': String(reply.retryAfter) } : {}),
        },
      });
    }
    const signal = init?.signal;
    const encoder = new TextEncoder();
    const body = new ReadableStream<Uint8Array>({
      async start(controller) {
        const push = (type: string, data: object) => controller.enqueue(encoder.encode(event(type, data)));
        signal?.addEventListener('abort', () => controller.error(new DOMException('Aborted', 'AbortError')));
        push('message_start', {
          message: {
            id: 'msg_e2e',
            type: 'message',
            role: 'assistant',
            content: [],
            model: 'claude-opus-5-5',
            stop_reason: null,
            stop_sequence: null,
            usage: { input_tokens: 1, output_tokens: 1 },
          },
        });
        let index = 0;
        if (reply.text) {
          push('content_block_start', { index, content_block: { type: 'text', text: '' } });
          for (let i = 0; i < reply.text.length; i += 8) {
            if (signal?.aborted) return;
            push('content_block_delta', { index, delta: { type: 'text_delta', text: reply.text.slice(i, i + 8) } });
            await wait(10);
          }
          if (reply.stall) return; // streamed so far, now waits for the abort
          push('content_block_stop', { index });
          index++;
        }
        (reply.tools ?? []).forEach(([name, args], n) => {
          push('content_block_start', {
            index,
            content_block: { type: 'tool_use', id: `toolu_e2e_${n}`, name, input: {} },
          });
          push('content_block_delta', {
            index,
            delta: { type: 'input_json_delta', partial_json: JSON.stringify(args) },
          });
          push('content_block_stop', { index });
          index++;
        });
        push('message_delta', {
          delta: {
            stop_reason: reply.tools?.length ? 'tool_use' : (reply.stopReason ?? 'end_turn'),
            stop_sequence: null,
          },
          usage: { output_tokens: 1 },
        });
        push('message_stop', {});
        controller.close();
      },
    });
    return new Response(body, { status: 200, headers: { 'content-type': 'text/event-stream' } });
  };
  return () => {
    window.fetch = real;
    delete (w as Partial<ChatMockWindow>).__chatRequests;
    delete (w as Partial<ChatMockWindow>).__chatScript;
  };
}
/* eslint-enable max-lines-per-function, tallylift/state-in-state-hooks */
