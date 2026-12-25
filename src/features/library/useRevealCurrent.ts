// On a wide screen the list sits beside the opened exercise. When the open exercise changes (Details on Train, a link),
// bring its row into view so the person sees where they are in the list (#763). `nearest` moves the list only when the
// row is cut off, so a tap on a row already in view does not jump.
import * as React from 'react';

export function useRevealCurrent<T extends HTMLElement>(id: string | null, rows: number) {
  const ref = React.useRef<T>(null);
  React.useEffect(() => {
    if (id === null) return;
    ref.current?.querySelector('[aria-current="page"]')?.scrollIntoView?.({ block: 'nearest' });
  }, [id, rows]);
  return ref;
}
