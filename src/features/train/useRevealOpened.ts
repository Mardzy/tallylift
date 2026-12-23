// When the person opens an exercise (Next, a tap in the list), bring its card into view above the tab bar instead of
// leaving its Log set and Reopen buttons below the fold, under the bar (#605). The card is keyed by its exercise, so
// every open mounts a fresh one: this runs on mount. Not when Train itself opens, so the page stays where it was.
// `nearest` moves the page only when the card is cut off.
import * as React from 'react';

export function useRevealOpened<T extends HTMLElement>(id: string, opened: boolean) {
  const ref = React.useRef<T>(null);
  React.useEffect(() => {
    if (opened) ref.current?.scrollIntoView?.({ block: 'nearest' });
  }, [id, opened]);
  return ref;
}
