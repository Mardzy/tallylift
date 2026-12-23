import { useState } from 'react';
import { saveDemoFiles } from '../../src/app/dataFolder';

/**
 * Replace the data folder's files (path to text, like `sampleFiles`). Saved in the first render, after the seed and
 * before the app reads its files; saving the same files again is harmless, so StrictMode's second run changes nothing.
 */
export function WithFiles({ files, children }: { files: Record<string, string>; children: React.ReactNode }) {
  useState(() => saveDemoFiles(files));
  return <>{children}</>;
}
