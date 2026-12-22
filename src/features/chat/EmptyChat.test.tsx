import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import type * as React from 'react';
import { afterEach, describe, expect, it } from 'vitest';
import { fakeClient, say } from '../../../lib/agent/fake-client';
import { createToolRegistry } from '../../../lib/agent/tools/registry';
import { createAgentWrites } from '../../../lib/agent/tools/write';
import { createCommandRunner } from '../../../lib/commands';
import { memoryFs } from '../../../lib/store/memory-fs';
import { ChatProvider, useChatContext } from './ChatContext';
import { EmptyChat } from './EmptyChat';
import { emptyChatStrings } from './strings';

const fs = memoryFs({});
const runner = createCommandRunner(fs, {});
const env = {
  writes: createAgentWrites(runner, fs),
  store: runner.store,
  context: () => ({ athlete: 'sam', units: 'metric' as const, today: '2026-12-12' }),
};

/** A stand-in for the composer of #171: a text box on the context's ref, showing the draft. */
function FakeComposer() {
  const draft = useChatContext(s => s.draft);
  const composerRef = useChatContext(s => s.composerRef);
  const send = useChatContext(s => s.send);
  const newConversation = useChatContext(s => s.newConversation);
  return (
    <>
      <textarea
        ref={composerRef as React.RefObject<HTMLTextAreaElement>}
        value={draft}
        readOnly
        aria-label="composer"
      />
      <button onClick={() => void send('hi')}>send</button>
      <button onClick={newConversation}>reset</button>
    </>
  );
}

function renderChat(replies = [say('Hello.')]) {
  const { client, requests } = fakeClient(replies);
  render(
    <QueryClientProvider client={new QueryClient()}>
      <ChatProvider env={env} client={client} registry={createToolRegistry([])}>
        <EmptyChat />
        <FakeComposer />
      </ChatProvider>
    </QueryClientProvider>,
  );
  return requests;
}

afterEach(cleanup);

describe('EmptyChat', () => {
  it('shows the heading, the confirm-rule line and exactly the three chips', () => {
    renderChat();
    expect(screen.getByRole('heading', { name: emptyChatStrings.heading })).toBeTruthy();
    expect(screen.getByText(emptyChatStrings.confirmRule)).toBeTruthy();
    const chips = screen.getAllByRole('listitem').map(li => li.textContent);
    expect(chips).toEqual(['50 for 10, then 50 for 7', 'Weighed 82.4 this morning', 'What did I lift last Push day?']);
  });

  it('puts a chip in the draft and focuses the composer without sending', () => {
    const requests = renderChat();
    fireEvent.click(screen.getByRole('button', { name: 'Weighed 82.4 this morning' }));
    const composer = screen.getByLabelText('composer') as HTMLTextAreaElement;
    expect(composer.value).toBe('Weighed 82.4 this morning');
    expect(document.activeElement).toBe(composer);
    expect(requests).toHaveLength(0);
    expect(screen.getByRole('heading', { name: emptyChatStrings.heading })).toBeTruthy();
  });

  it('goes once the first item exists and returns after a new conversation', async () => {
    renderChat();
    fireEvent.click(screen.getByText('send'));
    await waitFor(() => expect(screen.queryByRole('heading')).toBeNull());
    fireEvent.click(screen.getByText('reset'));
    expect(screen.getByRole('heading', { name: emptyChatStrings.heading })).toBeTruthy();
  });
});
