import * as React from 'react';

export interface DirtyGuard {
  /** True while the person is being asked whether to leave. */
  prompting: boolean;
  /** Stay on the form: the address bar already shows it again. */
  stay: () => void;
  /** Leave and lose the changes: go where the person was headed. */
  leave: () => void;
}

/**
 * Asks before a changed form is left. While `isDirty`, a move to another hash route (a link, or Back) is undone and
 * `prompting` turns on; `leave` then goes there for real. Closing the window gets the browser's own prompt.
 * Undoing a Back leaves the entry it came from showing this form's address, so Back again lands where it did before.
 */
export function useDirtyGuard(isDirty: boolean): DirtyGuard {
  const [target, setTarget] = React.useState<string | null>(null);
  const current = React.useRef(location.hash);
  const allow = React.useRef(false);

  React.useEffect(() => {
    if (!isDirty) {
      return;
    }
    const onHashChange = () => {
      if (allow.current || location.hash === current.current) {
        return;
      }
      const wanted = location.hash;
      history.replaceState(null, '', current.current || '#/');
      setTarget(wanted);
    };
    const onBeforeUnload = (event: BeforeUnloadEvent) => event.preventDefault();
    // Capture, so the guard undoes the move before the router's own listener reads the address bar.
    window.addEventListener('hashchange', onHashChange, true);
    window.addEventListener('beforeunload', onBeforeUnload);
    return () => {
      window.removeEventListener('hashchange', onHashChange, true);
      window.removeEventListener('beforeunload', onBeforeUnload);
    };
  }, [isDirty]);

  // A form that stops being dirty (saved, reset) forgets the address it guarded; its pending question is ignored below.
  React.useEffect(() => {
    if (!isDirty) {
      current.current = location.hash;
      allow.current = false;
    }
  }, [isDirty]);

  const stay = React.useCallback(() => setTarget(null), []);
  const leave = React.useCallback(() => {
    allow.current = true;
    const wanted = target;
    setTarget(null);
    if (wanted !== null) {
      location.hash = wanted;
    }
  }, [target]);

  return { prompting: isDirty && target !== null, stay, leave };
}
