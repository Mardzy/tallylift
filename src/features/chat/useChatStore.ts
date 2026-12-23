// Whether the AI coach is open (#168). Memory only: closing the app closes it. #130 adds the button that calls open().
// A plain external store, not a global one: it holds one flag and no data-folder content (Code rule 8).
import * as React from 'react';

export interface ChatState {
  isOpen: boolean;
  /** What had focus when it opened, so Close can give focus back. */
  opener: HTMLElement | null;
  open: () => void;
  close: () => void;
}

const listeners = new Set<() => void>();

function set(patch: Partial<ChatState>) {
  state = { ...state, ...patch };
  listeners.forEach(notify => notify());
}

let state: ChatState = {
  isOpen: false,
  opener: null,
  open: () => {
    // Already open: keep the first opener, so Close gives focus back to the screen, not to something inside the chat.
    if (state.isOpen) return;
    const active = document.activeElement;
    set({ isOpen: true, opener: active instanceof HTMLElement && active !== document.body ? active : null });
  },
  close: () => set({ isOpen: false }),
};

/** `getState()` for code outside React (and tests), `setState` for tests. */
export const chatStore = {
  getState: () => state,
  setState: (patch: Partial<ChatState>) => set(patch),
  subscribe: (notify: () => void) => {
    listeners.add(notify);
    return () => void listeners.delete(notify);
  },
};

/** Close the coach and forget what opened it: for tests and Storybook, which keep this module-level store between stories. Safe to call twice. */
export function resetChatStore(): void {
  chatStore.setState({ isOpen: false, opener: null });
}

/** One slice of the state; re-renders only when it changes. */
export function useChatStore<T>(selector: (s: ChatState) => T): T {
  return React.useSyncExternalStore(chatStore.subscribe, () => selector(state));
}
