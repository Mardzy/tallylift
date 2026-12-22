import * as React from 'react';
import type { ChatItem } from './items';
import { isAtBottom } from './transcript';

/**
 * Keeps the newest item in view as the conversation grows (a new item, or text streaming into the last one), unless
 * the person scrolled up: then it leaves the scroll alone until they come back to the bottom.
 */
export function useTranscriptScroll(items: ChatItem[], working: boolean) {
  const ref = React.useRef<HTMLDivElement | null>(null);
  const follow = React.useRef(true);
  const onScroll = () => {
    if (ref.current) follow.current = isAtBottom(ref.current);
  };
  const last = items.at(-1);
  const growth = last && 'text' in last ? last.text.length : 0;
  React.useLayoutEffect(() => {
    const box = ref.current;
    if (box && follow.current) box.scrollTop = box.scrollHeight;
  }, [items.length, growth, working]);
  return { ref, onScroll };
}
