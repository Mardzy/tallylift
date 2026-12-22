import { afterEach, describe, expect, it } from 'vitest';
import { useCoachStore } from '../../shared/coach';
import { KEY_HASH, openSetup, SETUP_HASH } from './setup';
import { chatStore } from './useChatStore';

afterEach(() => {
  location.hash = '';
  useCoachStore.setState({ returnTo: null });
  chatStore.setState({ isOpen: false });
});

describe('openSetup', () => {
  it('closes the chat, remembers the screen and opens the key form', () => {
    location.hash = '#/train';
    chatStore.setState({ isOpen: true });
    openSetup(KEY_HASH);
    expect(chatStore.getState().isOpen).toBe(false);
    expect(useCoachStore.getState().returnTo).toBe('#/train');
    expect(location.hash).toBe(KEY_HASH);
  });
  it('opens the AI coach screen from the no-key state', () => {
    location.hash = '#/results';
    openSetup(SETUP_HASH);
    expect(location.hash).toBe(SETUP_HASH);
    expect(useCoachStore.getState().returnTo).toBe('#/results');
  });
});
