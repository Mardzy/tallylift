import type * as React from 'react';
import type { RestoreOptions } from '../../shared/restore';

/** What the start choice does next: open the builder, or open the app with nothing in it. */
export type StartKind = 'wizard' | 'empty';

export interface FirstRunProps {
  /** A data folder can be picked (the desktop app). */
  canPickFolder: boolean;
  onSample: () => Promise<void>;
  onFolder: () => Promise<void>;
  /** The folder a backup is restored into: the app's own. */
  restoreTarget: RestoreOptions['open'];
  /** A backup was written there: open it. */
  onRestored: () => Promise<void>;
  onStart: (files: Record<string, string>, kind: StartKind) => Promise<void>;
  /** The GitHub connect screen, drawn by the caller, with a way back to the start choices. */
  renderGitHub: (onBack: () => void) => React.ReactNode;
}
