import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { fakeClient, say } from '../../../lib/agent/fake-client';
import { createToolRegistry } from '../../../lib/agent/tools/registry';
import { createAgentWrites } from '../../../lib/agent/tools/write';
import { createCommandRunner } from '../../../lib/commands';
import { memoryFs } from '../../../lib/store/memory-fs';
import { toCoachState, useCoachStore } from '../../shared/coach';
import { setSettings } from '../../shared/settings';
import { stubMatchMedia } from '../../ui/ListDetail/stubMatchMedia';
import { stubNoAnimation } from '../../ui/noAnimation';
import { ChatAssembly } from './ChatAssembly';
import { ChatProvider } from './ChatContext';
import { emptyChatStrings } from './strings';
import { chatStore } from './useChatStore';

const fs = memoryFs({});
const runner = createCommandRunner(fs, {});
const env = {
  writes: createAgentWrites(runner, fs),
  store: runner.store,
  context: () => ({ athlete: 'sam', units: 'metric' as const, today: '2026-12-12' }),
};

beforeAll(stubNoAnimation);
beforeEach(() => {
  setSettings({ leftHanded: false, theme: 'light' });
  useCoachStore.setState({ ...toCoachState(null), apiKey: 'sk-ant-test', returnTo: null });
  stubMatchMedia(360);
});
afterEach(() => {
  cleanup();
  chatStore.setState({ isOpen: false, opener: null });
  vi.unstubAllGlobals();
});

function openChat(replies = [say('Hello there.')]) {
  const { client, requests } = fakeClient(replies);
  render(
    <QueryClientProvider client={new QueryClient()}>
      <ChatProvider env={env} client={client} registry={createToolRegistry([])}>
        <ChatAssembly />
      </ChatProvider>
    </QueryClientProvider>,
  );
  act(() => chatStore.getState().open());
  return { requests, dialog: screen.getByRole('dialog', { name: 'AI coach' }) };
}

const type = (text: string) => {
  fireEvent.change(screen.getByRole('textbox', { name: 'Message the AI coach' }), { target: { value: text } });
  fireEvent.click(screen.getByRole('button', { name: 'Send' }));
};

describe('ChatAssembly', () => {
  it('opens on the empty chat above the composer, with no New conversation yet', () => {
    const { dialog } = openChat();
    expect(within(dialog).getByRole('heading', { name: emptyChatStrings.heading })).toBeTruthy();
    expect(within(dialog).getByRole('textbox', { name: 'Message the AI coach' })).toBeTruthy();
    expect(within(dialog).queryByRole('button', { name: 'New conversation' })).toBeNull();
  });

  it('sends a message and shows it with the streamed reply in place of the empty chat', async () => {
    const { dialog, requests } = openChat();
    type('How is my bench going?');
    await waitFor(() => expect(within(dialog).getByText('Hello there.')).toBeTruthy());
    expect(within(dialog).getByText('How is my bench going?')).toBeTruthy();
    expect(within(dialog).queryByRole('heading', { name: emptyChatStrings.heading })).toBeNull();
    expect(requests).toHaveLength(1);
  });

  it('clears the transcript and brings the empty chat back on New conversation', async () => {
    const { dialog } = openChat();
    type('hi');
    await waitFor(() => expect(within(dialog).getByText('Hello there.')).toBeTruthy());
    fireEvent.click(within(dialog).getByRole('button', { name: 'New conversation' }));
    expect(within(dialog).getByRole('heading', { name: emptyChatStrings.heading })).toBeTruthy();
    expect(within(dialog).queryByText('Hello there.')).toBeNull();
    expect(within(dialog).queryByRole('button', { name: 'New conversation' })).toBeNull();
  });

  it('keeps the conversation when the surface is closed and opened again', async () => {
    const { dialog } = openChat();
    type('hi');
    await waitFor(() => expect(within(dialog).getByText('Hello there.')).toBeTruthy());
    act(() => chatStore.getState().close());
    act(() => chatStore.getState().open());
    expect(screen.getByText('Hello there.')).toBeTruthy();
  });
});
