// Pure rules of the transcript (#170): when the working line shows, and when new items follow the bottom.
import type { ChatItem, ChatStatus } from './items';

/** How far from the bottom (px) still counts as "at the bottom", so a rounding gap does not stop the follow. */
export const BOTTOM_SLACK = 24;

/** The working line shows while Claude works and no answer text is streaming into the last item, or while a tool runs. */
export function showWorkingLine(items: ChatItem[], status: ChatStatus, runningTool: string | null = null): boolean {
  return status === 'working' && (runningTool !== null || items.at(-1)?.kind !== 'answer');
}

export interface ScrollBox {
  scrollTop: number;
  clientHeight: number;
  scrollHeight: number;
}

/** True when the person has not scrolled up: new items then scroll into view. */
export function isAtBottom(box: ScrollBox): boolean {
  return box.scrollHeight - box.scrollTop - box.clientHeight <= BOTTOM_SLACK;
}
