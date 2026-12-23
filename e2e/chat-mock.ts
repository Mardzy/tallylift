// A mocked Claude for the AI coach's e2e tests (#174): `api.anthropic.com` never sees a request, no key is real.
// `mockChat` answers each `POST /v1/messages` with the next canned reply, streamed the way the API streams, and keeps
// every request body so a test can check what was sent. A reply that `stall`s streams its text and then waits until
// the app aborts (Stop), which `page.route` can't do: it answers a request all at once, so the mock stands in for `fetch`.
import type { Page } from '@playwright/test';

export interface CannedReply {
  /** Streamed first, a few characters at a time. */
  text?: string;
  /** Tool calls after the text, as `[name, input]`. The reply then ends with `tool_use`, and the app sends the results. */
  tools?: [name: string, input: unknown][];
  /** Stream `text`, then wait for an abort instead of finishing. */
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

export interface ChatMock {
  /** The bodies of the requests made so far, parsed. */
  requests: () => Promise<{ model: string; messages: { role: string; content: unknown }[] }[]>;
}

const STORAGE = 'tallylift.coach';

/**
 * Install the mock and a saved key, then reload so the app starts with both. Call after the page has loaded; the mock
 * keeps its place in the script across reloads, so a test reloads only before sending.
 */
export async function mockChat(page: Page, replies: CannedReply[], options: { key?: boolean } = {}): Promise<ChatMock> {
  await page.addInitScript(
    ({ script, storage, key }) => {
      if (key) {
        localStorage.setItem(
          storage,
          JSON.stringify({ state: { model: 'claude-opus-5-5', aboutSeen: true }, version: 1 }),
        );
        // The browser build's secret store (src/shared/secrets/browserSecretStore.ts).
        localStorage.setItem('tallylift.secret.tallylift.anthropic-key', 'sk-ant-e2e-secret-x7Qa');
      }
      const w = window as unknown as { __chatRequests: unknown[]; __chatScript: typeof script };
      w.__chatRequests ??= [];
      w.__chatScript ??= script;
      const real = window.fetch.bind(window);
      const event = (type: string, data: object) => `event: ${type}\ndata: ${JSON.stringify({ type, ...data })}\n\n`;
      const wait = (ms: number) => new Promise(r => setTimeout(r, ms));
      window.fetch = async (input, init) => {
        const url = typeof input === 'string' ? input : input instanceof URL ? input.href : input.url;
        if (!url.startsWith('https://api.anthropic.com/v1/messages')) return real(input, init);
        w.__chatRequests.push(JSON.parse(String(init?.body ?? '{}')));
        const reply = w.__chatScript.shift();
        if (!reply) throw new Error('the e2e script ran out of replies');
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
            const aborted = () => controller.error(new DOMException('Aborted', 'AbortError'));
            signal?.addEventListener('abort', aborted);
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
            (reply.tools ?? []).forEach(([name, input], n) => {
              push('content_block_start', {
                index,
                content_block: { type: 'tool_use', id: `toolu_e2e_${n}`, name, input: {} },
              });
              push('content_block_delta', {
                index,
                delta: { type: 'input_json_delta', partial_json: JSON.stringify(input) },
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
    },
    { script: replies, storage: STORAGE, key: options.key ?? true },
  );
  await page.reload();
  return {
    requests: () => page.evaluate(() => (window as unknown as { __chatRequests: never[] }).__chatRequests),
  };
}
