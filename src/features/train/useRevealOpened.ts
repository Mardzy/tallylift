// When another exercise is opened (Next, a tap in the list), bring its card into view above the tab bar instead of
// leaving its Log set and Reopen buttons below the fold, under the bar (#605). Not on the first render: opening Train
// must not move the page.
import * as React from 'react';

export function useRevealOpened<T extends HTMLElement>(id: string) {
  const ref = React.useRef<T>(null);
  const shown = React.useRef(id);
  React.useEffect(() => {
    if (shown.current === id) return;
    shown.current = id;
    ref.current?.scrollIntoView?.({ block: 'nearest' });
  }, [id]);
  return ref;
}
