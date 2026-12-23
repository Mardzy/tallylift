import type { Decorator } from '@storybook/react-vite';
import { useEffect, useRef, useState } from 'react';
import { installFakeGitHub } from './fakeGitHub';

/** Run `setup` once, during the first render, before any child mounts. */
function useOnce(setup: () => void) {
  useState(setup);
}

function FakeGitHub({ children }: { children: React.ReactNode }) {
  // Installed while the first render runs, before the app can call GitHub. `??=` keeps StrictMode's second run of the
  // initializer from installing twice, and the effect installs again after its unmount and remount.
  const undo = useRef<(() => void) | undefined>(undefined);
  useOnce(() => {
    undo.current ??= installFakeGitHub();
  });
  useEffect(() => {
    undo.current ??= installFakeGitHub();
    return () => {
      undo.current?.();
      undo.current = undefined;
    };
  }, []);
  return <>{children}</>;
}

/**
 * A fake GitHub for the story (`me/training`, branch `main`): the sync talks to it in place of api.github.com, and the
 * story's steps change what it holds through `fakeGitHub`. The real `fetch` comes back when the story unmounts.
 *
 * Use it as `decorators: welcomeDecoratorsWith(withFakeGitHub)`.
 */
export const withFakeGitHub: Decorator = (Story, context) => (
  <FakeGitHub key={context.id}>
    <Story />
  </FakeGitHub>
);
