// On a wide screen the list sits beside the opened exercise. When the open exercise changes (Details on Train, a link),
// bring its row into view so the person sees where they are in the list (#763). `nearest` moves the list only when the
// row is cut off. It reveals once per open exercise, the first time its row is drawn, so Show more and a search do not
// pull the view back. The shell sends a screen opened from a link to its top in an effect that runs after this one and
// watches for one frame, so the reveal waits two frames, until that reset is over, and then has the last word.
import * as React from 'react';

export function useRevealCurrent<T extends HTMLElement>(id: string | null, rows: number) {
  const ref = React.useRef<T>(null);
  const revealed = React.useRef<string | null>(null);
  React.useEffect(() => {
    if (id === null) {
      revealed.current = null;
      return;
    }
    const row = ref.current?.querySelector('[aria-current="page"]');
    if (!row || revealed.current === id) return;
    let second = 0;
    const first = requestAnimationFrame(() => {
      second = requestAnimationFrame(() => {
        revealed.current = id;
        row.scrollIntoView?.({ block: 'nearest' });
      });
    });
    return () => {
      cancelAnimationFrame(first);
      cancelAnimationFrame(second);
    };
  }, [id, rows]);
  return ref;
}
