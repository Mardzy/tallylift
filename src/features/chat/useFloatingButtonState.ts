import { tokens } from '@fluentui/react-components';
import * as React from 'react';
import { PRIMARY_ACTION_ATTRIBUTE } from '../../ui';
import {
  anyUnder,
  isTypingTarget,
  keyboardUp,
  keyboardUpAtMount,
  MODAL_SELECTOR,
  trackTallest,
  type Box,
  type Viewport,
} from './primaryUnder';
import { chatStore, useChatStore } from './useChatStore';

export interface FloatingButtonState {
  /** Faded out and out of the tab order: the AI coach is open, the keyboard is up, or a primary button is under it. */
  yielded: boolean;
  onOpen: (event: React.MouseEvent<HTMLButtonElement>) => void;
  ref: React.RefObject<HTMLButtonElement | null>;
}

/** Whether the on-screen keyboard is up: the window got shorter than it was and something takes typing. */
function useKeyboardUp(): boolean {
  const [up, setUp] = React.useState(false);
  React.useEffect(() => {
    const viewport = window.visualViewport;
    const tracked: { current: Viewport | null } = { current: null };
    const update = () => {
      const height = Math.min(window.innerHeight, viewport?.height ?? window.innerHeight);
      const first = tracked.current === null;
      tracked.current = trackTallest(tracked.current, window.innerWidth, height);
      const typing = isTypingTarget(document.activeElement);
      const touch = window.matchMedia?.('(pointer: coarse)').matches ?? false;
      setUp(
        keyboardUp(tracked.current.tallest, height, typing) ||
          (first && keyboardUpAtMount(window.screen?.height ?? 0, height, typing, touch)),
      );
    };
    update();
    viewport?.addEventListener('resize', update);
    window.addEventListener('resize', update);
    document.addEventListener('focusin', update);
    document.addEventListener('focusout', update);
    return () => {
      viewport?.removeEventListener('resize', update);
      window.removeEventListener('resize', update);
      document.removeEventListener('focusin', update);
      document.removeEventListener('focusout', update);
    };
  }, []);
  return up;
}

const BRAND_FILLS = [
  tokens.colorBrandBackground,
  tokens.colorBrandBackgroundHover,
  tokens.colorBrandBackgroundPressed,
  tokens.colorBrandBackgroundSelected,
];

/**
 * The brand fills (resting, hover, pressed) as the browser computes them, read by borrowing the floating button's own
 * background for a moment (a style change, which the observer below doesn't watch, so it asks for no further check).
 */
function brandFills(from: HTMLElement): string[] {
  const before = from.style.backgroundColor;
  const fills = BRAND_FILLS.map(fill => {
    from.style.backgroundColor = fill;
    return getComputedStyle(from).backgroundColor;
  });
  from.style.backgroundColor = before;
  return fills;
}

/** Nine points across a box: its corners, edges and centre. */
function samplePoints(box: Box): [number, number][] {
  const xs = [box.left + 1, (box.left + box.right) / 2, box.right - 1];
  const ys = [box.top + 1, (box.top + box.bottom) / 2, box.bottom - 1];
  return xs.flatMap(x => ys.map((y): [number, number] => [x, y]));
}

/**
 * TEMPORARY, until the last screen drawing Fluent's own primary button (no marker) is rebuilt on `ui/Button`: any
 * button filled with the brand colour under the button counts as a primary one. Reads nine points, not every button
 * on the page, so a busy page costs the same as an empty one. Remove with the last legacy primary button.
 */
function brandFilledUnder(self: HTMLElement, button: Box): boolean {
  if (!document.elementsFromPoint) return false;
  const brand = brandFills(self);
  return samplePoints(button).some(([x, y]) =>
    document
      .elementsFromPoint(x, y)
      .some(
        el =>
          el !== self &&
          el.matches('.fui-Button') &&
          !el.closest('[data-surface]') &&
          brand.includes(getComputedStyle(el).backgroundColor),
      ),
  );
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
      // Not the AI coach's own buttons (Send, while its drawer slides away): the button is hidden while it is open.
      const boxes = Array.from(document.querySelectorAll(`[${PRIMARY_ACTION_ATTRIBUTE}]`))
        .filter(el => !el.closest('[data-surface]'))
        .map(el => el.getBoundingClientRect());
      // A modal (a Sheet, a dialog) has a scrim over the page: the button must not sit above it and take taps.
      const modal = document.querySelector(MODAL_SELECTOR) !== null;
      setUnder(modal || anyUnder(button, boxes) || (ref.current !== null && brandFilledUnder(ref.current, button)));
    };
    // One check a frame, however many scrolls and changes ask for one.
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(check);
    };
    schedule();
    window.addEventListener('scroll', schedule, { capture: true, passive: true });
    window.addEventListener('resize', schedule);
    // A button's fill fades between its resting, hover and pressed colours: check again when a fade ends.
    window.addEventListener('transitionend', schedule, true);
    window.addEventListener('change', schedule, true);
    const changes = new MutationObserver(schedule);
    changes.observe(document.body, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ['class', 'open', 'aria-modal'],
    });
    return () => {
      if (frame) cancelAnimationFrame(frame);
      window.removeEventListener('scroll', schedule, { capture: true });
      window.removeEventListener('resize', schedule);
      window.removeEventListener('transitionend', schedule, true);
      window.removeEventListener('change', schedule, true);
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
  const yielded = isOpen || keyboard || under;
  // A button that fades out for a primary button must not keep focus: it would be an invisible stop that Enter still
  // presses. Not for the AI coach opening (the drawer gives focus back to the button on Close), and not for the
  // keyboard (focus is in the field that brought it up).
  const fadedAway = under;
  React.useEffect(() => {
    if (fadedAway && ref.current && document.activeElement === ref.current) ref.current.blur();
  }, [fadedAway]);
  return { yielded, onOpen, ref };
}
