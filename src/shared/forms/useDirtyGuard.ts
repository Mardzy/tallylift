import * as React from 'react';
import { leaveOverlay } from '../../ui/useBackToClose';
import { blockNavigation, navigateUnguarded, type BlockedMove } from './historyGuard';

export interface DirtyGuard {
  /** True while the person is being asked whether to leave. */
  prompting: boolean;
  /** Stay on the form. */
  stay: () => void;
  /** Leave and lose the changes: make the move that was undone. */
  leave: () => void;
  /** Go to a hash route without asking. Use it to leave after a save, even in the same task as the form turning clean. */
  navigate: (hash: string) => void;
  /** Stop asking at once: after a save that leaves some other way, as by stepping back. */
  release: () => void;
}

/**
 * Asks before a changed form is left. While `isDirty`, a move to another hash route (a link, Back or Forward) is
 * undone with history navigation, so the history stays as it was, and `prompting` turns on; `leave` then makes the move.
 * After saving, leave with `navigate('#/route')`: the form isn't clean yet when that move happens.
 * Closing the window gets the browser's own prompt, where the WebView offers one.
 */
export function useDirtyGuard(isDirty: boolean): DirtyGuard {
  const [move, setMove] = React.useState<BlockedMove | null>(null);
  const unblock = React.useRef<(() => void) | null>(null);

  React.useEffect(() => {
    if (!isDirty) {
      return;
    }
    const onBeforeUnload = (event: BeforeUnloadEvent) => {
      event.preventDefault();
    };
    // The first undone move is the one asked about; one that comes while the dialog is open doesn't replace it.
    const lift = blockNavigation(next => setMove(current => current ?? next));
    unblock.current = lift;
    window.addEventListener('beforeunload', onBeforeUnload);
    return () => {
      lift();
      setMove(null);
      window.removeEventListener('beforeunload', onBeforeUnload);
    };
  }, [isDirty]);

  const stay = React.useCallback(() => setMove(null), []);
  const leave = React.useCallback(() => {
    setMove(null);
    // The dialog holds a layer of history for Back: it has to go before the move is made.
    if (move) leaveOverlay(move.proceed);
  }, [move]);

  const release = React.useCallback(() => unblock.current?.(), []);
  return { prompting: move !== null, stay, leave, navigate: navigateUnguarded, release };
}
