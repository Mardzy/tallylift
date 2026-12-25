import * as React from 'react';

/**
 * Remembers the element that had focus when `open` turns on and gives focus back to it when `open` turns off,
 * unless focus has already gone somewhere real or the element left the page.
 */
export function useRestoreFocus(open: boolean) {
  React.useLayoutEffect(() => {
    if (!open) {
      return;
    }
    const active = document.activeElement;
    const opener = active instanceof HTMLElement && active !== document.body ? active : null;
    return () => {
      // The dialog's own buttons are still in the page for a moment, so look after they have gone.
      requestAnimationFrame(() => {
        const now = document.activeElement;
        if (opener?.isConnected && (now === document.body || now === null)) {
          opener.focus();
        }
      });
    };
  }, [open]);
}
