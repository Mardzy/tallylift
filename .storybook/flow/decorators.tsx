import type { Decorator } from '@storybook/react-vite';
import { useEffect, useRef, useState } from 'react';
import { AppProviders } from '../../src/app/AppProviders';
import { Shell } from '../../src/app/shell';
import { freezeClock } from './clock';
import { seedConnected, seedSampleData, seedWelcome } from './seed';

/** Run `setup` once, during the first render of this story, before any child mounts; `key` remounts it per story. */
function useOnce(setup: () => void) {
  useState(setup);
}

function SampleData({ children }: { children: React.ReactNode }) {
  useOnce(seedSampleData);
  return <>{children}</>;
}

function Welcome({ children }: { children: React.ReactNode }) {
  useOnce(seedWelcome);
  return <>{children}</>;
}

function Connected({ children }: { children: React.ReactNode }) {
  useOnce(seedConnected);
  return <>{children}</>;
}

function FrozenClock({ children }: { children: React.ReactNode }) {
  // Frozen in the first render, before any child reads the time, and again after StrictMode's unmount and remount.
  const undo = useRef<(() => void) | undefined>(undefined);
  useOnce(() => {
    undo.current = freezeClock();
  });
  useEffect(() => {
    undo.current ??= freezeClock();
    return () => {
      undo.current?.();
      undo.current = undefined;
    };
  }, []);
  return <>{children}</>;
}

/** Each story starts from a fresh seed: the bundled sample data (athlete Sam), nothing else saved. */
export const withSampleData: Decorator = (Story, context) => (
  <SampleData key={context.id}>
    <Story />
  </SampleData>
);

/** Each story starts on a device that has never run the app: the welcome screen, no data folder, no GitHub. */
export const withWelcome: Decorator = (Story, context) => (
  <Welcome key={context.id}>
    <Story />
  </Welcome>
);

/** Each story starts on a device already synced with the fake GitHub repository `me/training`. */
export const withConnected: Decorator = (Story, context) => (
  <Connected key={context.id}>
    <Story />
  </Connected>
);

/** Time stands at 2026-12-11 09:00, the sample data's planned day, until the story unmounts. */
export const withFrozenClock: Decorator = (Story, context) => (
  <FrozenClock key={context.id}>
    <Story />
  </FrozenClock>
);

/**
 * The real app around the story: `AppProviders` and `Shell` (navigation and router), opened at the route named by
 * `parameters.flow.route` (`today` by default). The story's own render is not drawn; the app is the story.
 */
export const withAppShell: Decorator = (_Story, context) => {
  const route = (context.parameters.flow as { route?: string } | undefined)?.route ?? 'today';
  return <AppShell key={context.id} route={route} />;
};

function AppShell({ route }: { route: string }) {
  useOnce(() => history.replaceState(null, '', `#/${route}`));
  return (
    <AppProviders>
      <Shell />
    </AppProviders>
  );
}

/**
 * What a flow story uses, in Storybook's order (first is innermost): the app, inside the clock, inside the seed, so the
 * seed is written before the app reads it. Use `decorators: flowDecorators` and `parameters: flowParameters`.
 */
export const flowDecorators: Decorator[] = [withAppShell, withFrozenClock, withSampleData];

/**
 * `flowDecorators` with `extra` between the app and the clock (innermost last): a decorator for one story's setup, such
 * as `withChatMock`, runs after the seed and before the app starts. The app draws itself, so a decorator inside it never runs.
 */
export const flowDecoratorsWith = (...extra: Decorator[]): Decorator[] => [
  withAppShell,
  ...extra,
  withFrozenClock,
  withSampleData,
];

/** Full-bleed, and the story is a flow, so the stories spec and the docs page leave it out. */
export const flowParameters = { layout: 'fullscreen', docs: { disable: true } } as const;

/** `flowDecoratorsWith(...extra)` for a story that starts on the welcome screen instead of the sample data. */
export const welcomeDecoratorsWith = (...extra: Decorator[]): Decorator[] => [
  withAppShell,
  ...extra,
  withFrozenClock,
  withWelcome,
];

/** `welcomeDecoratorsWith` for a story that starts already connected to the fake GitHub repository. */
export const connectedDecoratorsWith = (...extra: Decorator[]): Decorator[] => [
  withAppShell,
  ...extra,
  withFrozenClock,
  withConnected,
];
