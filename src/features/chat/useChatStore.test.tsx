import { afterEach, describe, expect, it } from 'vitest';
import { chatStore } from './useChatStore';

afterEach(() => {
  chatStore.setState({ isOpen: false, opener: null });
  document.body.innerHTML = '';
});

describe('useChatStore', () => {
  it('opens and closes', () => {
    chatStore.getState().open();
    expect(chatStore.getState().isOpen).toBe(true);
    chatStore.getState().close();
    expect(chatStore.getState().isOpen).toBe(false);
  });

  it('remembers the element that had focus when it opened', () => {
    const button = document.createElement('button');
    document.body.append(button);
    button.focus();
    chatStore.getState().open();
    expect(chatStore.getState().opener).toBe(button);
  });

  it('remembers nothing when nothing had focus', () => {
    chatStore.getState().open();
    expect(chatStore.getState().opener).toBeNull();
  });

  it('keeps the first opener when opened again while open', () => {
    const first = document.createElement('button');
    const second = document.createElement('button');
    document.body.append(first, second);
    first.focus();
    chatStore.getState().open();
    second.focus();
    chatStore.getState().open();
    expect(chatStore.getState().opener).toBe(first);
  });
});
