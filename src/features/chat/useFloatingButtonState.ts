import * as React from 'react';
import { PRIMARY_ACTION_ATTRIBUTE } from '../../ui';
import { anyUnder, keyboardUp } from './primaryUnder';
import { chatStore, useChatStore } from './useChatStore';

export interface FloatingButtonState {
  /** Faded out and out of the tab order: the AI coach is open, the keyboard is up, or a primary button is under it. */
  yielded: boolean;
  onOpen: (event: React.MouseEvent<HTMLButtonElement>) => void;
  ref: React.RefObject<HTMLButtonElement | null>;
}

/** Whether the on-screen keyboard is up, from the visual viewport. */
function useKeyboardUp(): boolean {
  const [up, setUp] = React.useState(false);
  React.useEffect(() => {
    const viewport = window.visualViewport;
    if (!viewport) return;
    const update = () => setUp(keyboardUp(window.innerHeight, viewport.height));
    update();
    viewport.addEventListener('resize', update);
    return () => viewport.removeEventListener('resize', update);
  }, []);
  return up;
}

/** Whether a primary button is under the button now, checked as the page scrolls, resizes or changes. */
function usePrimaryUnder(ref: React.RefObject<HTMLElement | null>): boolean {
  const [under, setUnder] = React.useState(false);
  React.useEffect(() => {
    let frame = 0;
    const check = () => {
      frame = 0;
      const button = ref.current?.getBoundingClientRect();
      if (!button) return;
      const boxes = Array.from(document.querySelectorAll(`[${PRIMARY_ACTION_ATTRIBUTE}]`), el =>
        el.getBoundingClientRect(),
      );
      setUnder(anyUnder(button, boxes));
    };
    // One check a frame, however many scrolls and changes ask for one.
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(check);
    };
    schedule();
    window.addEventListener('scroll', schedule, { capture: true, passive: true });
    window.addEventListener('resize', schedule);
    const changes = new MutationObserver(schedule);
    changes.observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['class'] });
    return () => {
      if (frame) cancelAnimationFrame(frame);
      window.removeEventListener('scroll', schedule, { capture: true });
      window.removeEventListener('resize', schedule);
      changes.disconnect();
    };
  }, [ref]);
  return under;
}

/** What the floating AI coach button does: opens the AI coach, and yields while it would be in the way. */
export function useFloatingButtonState(): FloatingButtonState {
  const ref = React.useRef<HTMLButtonElement>(null);
  const isOpen = useChatStore(s => s.isOpen);
  const keyboard = useKeyboardUp();
  const under = usePrimaryUnder(ref);
  const onOpen = React.useCallback((event: React.MouseEvent<HTMLButtonElement>) => {
    // Safari does not focus a button on click, so give the store the button itself to return focus to.
    chatStore.getState().open();
    chatStore.setState({ opener: event.currentTarget });
  }, []);
  return { yielded: isOpen || keyboard || under, onOpen, ref };
}
