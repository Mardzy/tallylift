import type * as React from 'react';
import { ChatHeader } from './ChatHeader';

/** The header and the slot for the transcript and composer (#174). */
export function ChatBody({
  host,
  className,
  contentClassName,
}: {
  host: HTMLElement;
  className: string;
  contentClassName: string;
}): React.ReactElement {
  const slot = (node: HTMLDivElement | null) => {
    if (node && host.parentElement !== node) node.appendChild(host);
  };
  return (
    <div className={className}>
      <ChatHeader />
      <div ref={slot} className={contentClassName} />
    </div>
  );
}
