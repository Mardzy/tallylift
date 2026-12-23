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
