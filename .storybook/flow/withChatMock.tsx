import type { Decorator } from '@storybook/react-vite';
import { useEffect, useRef, useState } from 'react';
import {
  COACH_KEY_SLOT,
  COACH_SETTINGS_SLOT,
  MOCK_COACH_KEY,
  MOCK_COACH_SETTINGS,
  installChatMock,
  type CannedReply,
} from '../../src/shared/testing/chatMock';

/** Install the mock, and the saved key unless `key` is false, in the first render so the app reads both when it starts. */
function install(replies: CannedReply[], key: boolean): () => void {
  if (key) {
    localStorage.setItem(COACH_SETTINGS_SLOT, MOCK_COACH_SETTINGS);
    localStorage.setItem(COACH_KEY_SLOT, MOCK_COACH_KEY);
  }
  const uninstall = installChatMock(replies.map(reply => ({ ...reply })));
  return () => {
    uninstall();
    localStorage.removeItem(COACH_SETTINGS_SLOT);
    localStorage.removeItem(COACH_KEY_SLOT);
  };
}

/** Run `setup` once, during the first render, before any child mounts. */
function useOnce(setup: () => void) {
  useState(setup);
}

export function ChatMock({
  replies,
  withKey,
  children,
}: {
  replies: CannedReply[];
  withKey: boolean;
  children: React.ReactNode;
}) {
  // Installed while the first render runs, before any child reads the key. `??=` keeps StrictMode's second run of the
  // initializer from installing twice, and the effect installs again after its unmount and remount.
  const undo = useRef<(() => void) | undefined>(undefined);
  useOnce(() => {
    undo.current ??= install(replies, withKey);
  });
  useEffect(() => {
    undo.current ??= install(replies, withKey);
    return () => {
      undo.current?.();
      undo.current = undefined;
    };
  }, [replies, withKey]);
  return <>{children}</>;
}

/**
 * A mocked Claude for the story (the same one the e2e tests use): each request the AI coach makes gets the next of
 * `replies`, streamed like the API streams, and no request leaves the page. A saved key is installed too, so the
 * coach opens ready to use (`{ key: false }` for the no-key screens). Both are removed when the story unmounts.
 *
 * Use it as `decorators: flowDecoratorsWith(withChatMock(replies))`: it must sit inside the seed, which clears every saved key, and outside the app.
 */
export const withChatMock =
  (replies: CannedReply[], options: { key?: boolean } = {}): Decorator =>
  (Story, context) => (
    <ChatMock key={context.id} replies={replies} withKey={options.key ?? true}>
      <Story />
    </ChatMock>
  );

/** What `parameters.chat` holds for `withChatParameters`. */
export interface ChatParameters {
  replies: CannedReply[];
  /** False for the no-key screens. */
  key?: boolean;
}

/**
 * `withChatMock`, with the replies read from the story's `parameters.chat`, so one file of stories gives each story its
 * own script: `decorators: flowDecoratorsWith(withChatParameters)` on the meta, `parameters: { chat: { replies } }` on a story.
 */
export const withChatParameters: Decorator = (Story, context) => {
  const { replies, key } = (context.parameters.chat as ChatParameters | undefined) ?? { replies: [] };
  return withChatMock(replies, { key: key ?? true })(Story, context);
};
