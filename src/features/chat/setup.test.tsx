import { afterEach, describe, expect, it, vi } from 'vitest';
import { useCoachStore } from '../../shared/coach';
import { KEY_HASH, openSetup, performAction } from './setup';
import { chatStore } from './useChatStore';

afterEach(() => {
  location.hash = '';
  useCoachStore.setState({ returnTo: null, reopenChat: false });
  chatStore.setState({ isOpen: false });
});

describe('openSetup', () => {
  it('closes the chat, remembers the screen and that the chat comes back, and opens the key form', () => {
    location.hash = '#/train';
    chatStore.setState({ isOpen: true });
    openSetup();
    expect(chatStore.getState().isOpen).toBe(false);
    expect(useCoachStore.getState()).toMatchObject({ returnTo: '#/train', reopenChat: true });
    expect(location.hash).toBe(KEY_HASH);
  });
});

describe('performAction', () => {
  it('runs the chat’s own actions and opens the key setup for the others', () => {
    const own = { retry: vi.fn(async () => undefined), newConversation: vi.fn() };
    void performAction('retry', own);
    void performAction('newConversation', own);
    expect(own.retry).toHaveBeenCalledTimes(1);
    expect(own.newConversation).toHaveBeenCalledTimes(1);
    void performAction('fixKey', own);
    expect(location.hash).toBe(KEY_HASH);
    location.hash = '';
    void performAction('setup', own);
    expect(location.hash).toBe(KEY_HASH);
  });
});
