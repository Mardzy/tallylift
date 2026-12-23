// When an exercise is opened (Next, Reopen, a tap in the list), bring its card into view above the tab bar instead of
// leaving its Log set and Reopen buttons below the fold, under the bar (#605). The card is keyed by its exercise, so
// every open mounts a fresh one: this runs on mount. `nearest` moves the page only when the card is cut off.
import * as React from 'react';

export function useRevealOpened<T extends HTMLElement>(id: string) {
  const ref = React.useRef<T>(null);
  React.useEffect(() => {
    ref.current?.scrollIntoView?.({ block: 'nearest' });
  }, [id]);
  return ref;
}
