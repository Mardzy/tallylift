import { act, cleanup, render, screen } from '@testing-library/react';
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { setSettings } from '../../shared/settings';
import { stubMatchMedia } from '../../ui/ListDetail/stubMatchMedia';
import { stubNoAnimation } from '../../ui/noAnimation';
import { ChatStateProvider } from './ChatContext';
import { ChatSurface } from './ChatSurface';
import type { ChatItem, ChatStatus } from './items';
import { Transcript } from './Transcript';
import { chatStore } from './useChatStore';
import type { ChatState } from './useChatState';

const noop = () => undefined;
const state = (items: ChatItem[], status: ChatStatus): ChatState => ({
  items,
  status,
  draft: '',
  setDraft: noop,
  composerRef: { current: null },
  focusComposer: noop,
  send: async () => undefined,
  stop: noop,
  newConversation: noop,
  resume: async () => undefined,
  undo: async () => undefined,
});

const user: ChatItem = { key: 'u1', kind: 'user', text: 'Bench 60 for 8' };
const answer = (text: string): ChatItem => ({ key: 'a1', kind: 'answer', text });

/** The transcript inside the surface (it reads the surface's left-handed flag), with the sheet open. */
const ui = (value: ChatState) => (
  <ChatStateProvider value={value}>
    <ChatSurface>
      <Transcript />
    </ChatSurface>
  </ChatStateProvider>
);
const show = (value: ChatState) => {
  stubMatchMedia(360);
  const view = render(ui(value));
  act(() => chatStore.getState().open());
  return view;
};

beforeAll(stubNoAnimation);

beforeEach(() => setSettings({ leftHanded: false, theme: 'light' }));
afterEach(() => {
  cleanup();
  chatStore.setState({ isOpen: false, opener: null });
  vi.unstubAllGlobals();
});

describe('Transcript', () => {
  it('renders your message and the answer in order', () => {
    show(state([user, answer('Logged.')], 'idle'));
    const texts = screen.getByRole('log').textContent;
    expect(texts?.indexOf('Bench 60 for 8')).toBeLessThan(texts!.indexOf('Logged.'));
  });

  it('is a polite live region', () => {
    show(state([user], 'idle'));
    expect(screen.getByRole('log', { name: 'Conversation' }).getAttribute('aria-live')).toBe('polite');
  });

  it('grows the last answer without remounting it', () => {
    const view = show(state([user, answer('Log')], 'working'));
    const node = screen.getByText('Log');
    view.rerender(ui(state([user, answer('Logged it')], 'working')));
    expect(screen.getByText('Logged it')).toBe(node);
  });

  it('shows the working line only while working with no text yet', () => {
    const view = show(state([user], 'working'));
    expect(screen.getByText('Working…')).toBeTruthy();
    view.rerender(ui(state([user, answer('Hi')], 'working')));
    expect(screen.queryByText('Working…')).toBeNull();
    view.rerender(ui(state([user], 'idle')));
    expect(screen.queryByText('Working…')).toBeNull();
  });

  it('renders nothing for kinds with no component yet', () => {
    show(state([user, { key: 's', kind: 'stepLimit' }], 'idle'));
    expect(screen.getByRole('log').children).toHaveLength(1);
  });

  it('puts your bubble on the trailing side, and the leading side when left-handed', () => {
    show(state([user], 'idle'));
    const bubble = screen.getByText('Bench 60 for 8');
    const before = getComputedStyle(bubble).alignSelf;
    cleanup();
    act(() => setSettings({ leftHanded: true, theme: 'light' }));
    show(state([user], 'idle'));
    expect(before).toBe('flex-end');
    expect(getComputedStyle(screen.getByText('Bench 60 for 8')).alignSelf).toBe('flex-start');
  });
});
