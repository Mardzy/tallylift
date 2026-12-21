// A scripted ChatClient for tests (#126): no network, no key. Each `send` returns the next scripted reply and keeps
// a copy of the request, because the loop goes on changing its messages array afterwards.
import type { ChatClient, ChatReply, ChatRequest, ContentBlock } from './client.ts';
import type { ChatClientError } from './client.ts';

export type Scripted = ChatReply | ChatClientError | Error | ((request: ChatRequest) => ChatReply);

export const say = (text: string, stopReason = 'end_turn'): ChatReply => ({
  content: [{ type: 'text', text }],
  stopReason,
});

/** A reply of tool calls: `[name, input]` each, with ids t1, t2 … counting on from `first`. */
export const call = (calls: [string, unknown][], first = 1): ChatReply => ({
  content: calls.map(([name, input], i): ContentBlock => ({ type: 'tool_use', id: `t${first + i}`, name, input })),
  stopReason: 'tool_use',
});

export function fakeClient(script: Scripted[]) {
  const requests: ChatRequest[] = [];
  const client: ChatClient = {
    send: (request, onText, signal) => {
      requests.push(JSON.parse(JSON.stringify(request)) as ChatRequest);
      const next = script.shift();
      if (signal?.aborted) return Promise.reject(new Error('aborted'));
      if (next === undefined) return Promise.reject(new Error('the script ran out'));
      if (next instanceof Error) return Promise.reject(next);
      const reply = typeof next === 'function' ? next(request) : next;
      for (const block of reply.content) if (block.type === 'text') onText(String(block.text));
      return Promise.resolve(reply);
    },
  };
  return { client, requests };
}
