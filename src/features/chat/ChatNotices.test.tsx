import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { ChatClientError } from '../../../lib/agent/client';
import { fakeClient, say } from '../../../lib/agent/fake-client';
import { z } from 'zod';
import { call } from '../../../lib/agent/fake-client';
import { createToolRegistry } from '../../../lib/agent/tools/registry';
import { createAgentWrites, writeTool } from '../../../lib/agent/tools/write';
import { exerciseHistory } from '../../../lib/agent/tools/read';
import { defineCommand, fail } from '../../../lib/commands';
import { createCommandRunner } from '../../../lib/commands';
import { memoryFs } from '../../../lib/store/memory-fs';
import { toCoachState, useCoachStore } from '../../shared/coach';
import { setSettings } from '../../shared/settings';
import { stubMatchMedia } from '../../ui/ListDetail/stubMatchMedia';
import { stubNoAnimation } from '../../ui/noAnimation';
import { ChatAssembly } from './ChatAssembly';
import { ChatProvider } from './ChatContext';
import { errorStrings, noKeyStrings } from './strings';
import { chatStore } from './useChatStore';
import type { Scripted } from '../../../lib/agent/fake-client';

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
  useCoachStore.setState({ ...toCoachState(null), keyStatus: 'ready', apiKey: 'sk-ant-test', returnTo: null });
  stubMatchMedia(360);
  location.hash = '#/train';
});
afterEach(() => {
  cleanup();
  chatStore.setState({ isOpen: false, opener: null });
  vi.unstubAllGlobals();
});

function openChat(script: Scripted[], tools: Parameters<typeof createToolRegistry>[0] = []) {
  const { client, requests } = fakeClient(script);
  render(
    <QueryClientProvider client={new QueryClient()}>
      <ChatProvider env={env} client={client} registry={createToolRegistry(tools)}>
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

describe('the AI coach when it can not answer', () => {
  it('without a key shows the pitch, Set up and Hide the AI button, and no composer', () => {
    useCoachStore.setState({ apiKey: null });
    const { dialog } = openChat([]);
    expect(within(dialog).getByRole('heading', { name: noKeyStrings.heading })).toBeTruthy();
    expect(within(dialog).queryByRole('textbox')).toBeNull();
    fireEvent.click(within(dialog).getByRole('button', { name: noKeyStrings.setUp }));
    expect(location.hash).toBe('#/more/coach/key');
    expect(useCoachStore.getState()).toMatchObject({ returnTo: '#/train', reopenChat: true });
    expect(chatStore.getState().isOpen).toBe(false);
  });

  it('Hide the AI button closes the chat', () => {
    useCoachStore.setState({ apiKey: null });
    const { dialog } = openChat([]);
    fireEvent.click(within(dialog).getByRole('button', { name: noKeyStrings.hide }));
    expect(chatStore.getState().isOpen).toBe(false);
    expect(useCoachStore.getState().buttonDismissed).toBe(true);
  });

  it('shows a refused reply as a notice with no button', async () => {
    const { dialog } = openChat([say('', 'refusal')]);
    type('hi');
    await waitFor(() => expect(within(dialog).getByText(errorStrings.refused)).toBeTruthy());
    expect(within(dialog).queryByRole('button', { name: errorStrings.tryAgain })).toBeNull();
  });

  it('a bad key offers Fix the key, which opens the key form and returns here', async () => {
    const { dialog } = openChat([new ChatClientError('bad_key')]);
    type('hi');
    await waitFor(() => expect(within(dialog).getByText(errorStrings.badKey)).toBeTruthy());
    fireEvent.click(within(dialog).getByRole('button', { name: errorStrings.fixKey }));
    expect(location.hash).toBe('#/more/coach/key');
    expect(useCoachStore.getState().returnTo).toBe('#/train');
  });

  it('a rate limit says when to retry, and Try again resends the last message once', async () => {
    const { dialog, requests } = openChat([new ChatClientError('rate_limited', 20), say('Done.')]);
    type('hi');
    await waitFor(() => expect(within(dialog).getByText(/in 20 seconds/)).toBeTruthy());
    fireEvent.click(within(dialog).getByRole('button', { name: errorStrings.tryAgain }));
    await waitFor(() => expect(within(dialog).getByText('Done.')).toBeTruthy());
    expect(within(dialog).queryByText(/Too many messages/)).toBeNull();
    expect(within(dialog).getAllByText('hi')).toHaveLength(1);
    expect(requests).toHaveLength(2);
  });

  it('too long offers New conversation, which brings the empty chat back', async () => {
    const { dialog } = openChat([say('', 'model_context_window_exceeded')]);
    type('hi');
    await waitFor(() => expect(within(dialog).getByText(errorStrings.tooLong)).toBeTruthy());
    fireEvent.click(within(dialog).getAllByRole('button', { name: errorStrings.newConversation }).at(-1)!);
    await waitFor(() => expect(within(dialog).queryByText(errorStrings.tooLong)).toBeNull());
  });

  it('with the key gone mid-conversation shows the setup pitch, not a notice', async () => {
    const { dialog } = openChat([say('Hello.')]);
    type('hi');
    await waitFor(() => expect(within(dialog).getByText('Hello.')).toBeTruthy());
    act(() => {
      useCoachStore.setState({ apiKey: null });
    });
    expect(within(dialog).getByRole('heading', { name: noKeyStrings.heading })).toBeTruthy();
    expect(within(dialog).queryByRole('textbox')).toBeNull();
  });

  it('Try again moves focus to the composer, as its button goes away with the notice', async () => {
    const { dialog } = openChat([new ChatClientError('overloaded'), say('Done.')]);
    type('hi');
    await waitFor(() => expect(within(dialog).getByText(errorStrings.overloaded)).toBeTruthy());
    fireEvent.click(within(dialog).getByRole('button', { name: errorStrings.tryAgain }));
    await waitFor(() => expect(within(dialog).getByText('Done.')).toBeTruthy());
    expect(document.activeElement).toBe(within(dialog).getByRole('textbox', { name: 'Message the AI coach' }));
  });
});

describe('a command the guards refuse', () => {
  const refuse = (code: 'not_found' | 'stale', candidates: string[]) =>
    writeTool(defineCommand({ name: 'move', input: z.strictObject({}), run: async () => fail(code, { candidates }) }), {
      tier: 'apply',
      description: 'Test only.',
    });

  it('not_found offers each candidate as a button that sends its name', async () => {
    const { dialog, requests } = openChat(
      [call([['move', {}]]), say('Which one?'), say('Logged to Incline Press.')],
      [refuse('not_found', ['Incline Press', 'Bench Press'])],
    );
    type('80 for 8 on incline');
    await waitFor(() => expect(within(dialog).getByRole('button', { name: 'Incline Press' })).toBeTruthy());
    expect(within(dialog).getByText(errorStrings.notFound)).toBeTruthy();
    fireEvent.click(within(dialog).getByRole('button', { name: 'Incline Press' }));
    await waitFor(() => expect(within(dialog).getByText('Logged to Incline Press.')).toBeTruthy());
    expect(requests).toHaveLength(3);
    expect(within(dialog).queryByText(errorStrings.notFound)).toBeNull();
    expect(document.activeElement).toBe(within(dialog).getByRole('textbox', { name: 'Message the AI coach' }));
  });

  it('stale says that change was not written, and Try again sends that turn’s message once more and clears the notice', async () => {
    const { dialog, requests } = openChat(
      [call([['move', {}]]), say('Your log changed.'), say('Done.')],
      [refuse('stale', [])],
    );
    type('80 for 8');
    await waitFor(() => expect(within(dialog).getByText(errorStrings.stale)).toBeTruthy());
    fireEvent.click(within(dialog).getByRole('button', { name: errorStrings.tryAgain }));
    await waitFor(() => expect(within(dialog).getByText('Done.')).toBeTruthy());
    expect(within(dialog).queryByText(errorStrings.stale)).toBeNull();
    expect(requests).toHaveLength(3);
    expect(within(dialog).getAllByText('80 for 8')).toHaveLength(2);
  });

  it('a failed read shows neither the notice nor chips: its detail is for Claude', async () => {
    const { dialog } = openChat(
      [call([['exercise_history', { exercise: 'zzz' }]]), say('No such exercise.')],
      [exerciseHistory],
    );
    type('history of zzz');
    await waitFor(() => expect(within(dialog).getByText('No such exercise.')).toBeTruthy());
    expect(within(dialog).queryByText(errorStrings.notFound)).toBeNull();
    expect(within(dialog).queryByText(errorStrings.notFoundPick)).toBeNull();
  });
});
