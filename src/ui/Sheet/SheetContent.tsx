import * as React from 'react';

export interface SheetContentProps {
  /** The element that holds the children for as long as the sheet is open. */
  host: HTMLElement;
  className?: string | undefined;
}

/** A slot that adopts the host element, so the children inside it survive a move to another surface. */
export function SheetContent({ host, className }: SheetContentProps) {
  const slot = React.useCallback(
    (node: HTMLDivElement | null) => {
      if (node) node.appendChild(host);
    },
    [host],
  );
  return <div ref={slot} className={className} />;
}
