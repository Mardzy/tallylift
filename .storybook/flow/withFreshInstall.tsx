import type { Decorator } from '@storybook/react-vite';
import { useState } from 'react';
import { clearDemoFiles, writeDataDir } from '../../src/app/dataFolder';
import { DISCLAIMER_KEY } from '../../src/shared/storage/disclaimerAck';

/**
 * Make the browser demo a fresh install: no data folder open and no agreement saved, so the app starts on the welcome
 * screen. Setting the same state twice is harmless, so StrictMode's second run of the initializer changes nothing.
 */
function freshInstall(): void {
  writeDataDir(null);
  clearDemoFiles();
  localStorage.removeItem(DISCLAIMER_KEY);
}

export function FreshInstall({ children }: { children: React.ReactNode }) {
  useState(freshInstall); // in the first render, before the app reads the data folder
  return <>{children}</>;
}

/**
 * The app opens as on a first launch: the welcome screen, with no data folder and the health notice not yet agreed.
 * The units stay metric (the seed's) and the clock stays frozen. Use it as
 * `decorators: flowDecoratorsWith(withFreshInstall)`: it must sit inside the seed, which opens the sample data, and
 * outside the app.
 */
export const withFreshInstall: Decorator = (Story, context) => (
  <FreshInstall key={context.id}>
    <Story />
  </FreshInstall>
);
