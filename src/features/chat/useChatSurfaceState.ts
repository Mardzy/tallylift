import * as React from 'react';
import { dismissCoachButton, useCoachStore } from '../../shared/coach';
import { focusHeading } from '../../shared/focus';
import { useSettings } from '../../shared/settings';
import { breakpointMedium, breakpointWide, useMediaQuery } from '../../ui';
import { surfaceMode, type SurfaceMode } from './surfaceMode';
import { chatStore, useChatStore } from './useChatStore';

export interface ChatSurfaceState {
  isOpen: boolean;
  mode: SurfaceMode;
  /** Left-handed mode: the panel opens on the left and the header mirrors. */
  mirrored: boolean;
  close: () => void;
  onOpenChange: (_: unknown, data: { open: boolean }) => void;
}

/** The surface for the current width, and closing it with focus going back to what opened it. */
export function useChatSurfaceState(): ChatSurfaceState {
  const isOpen = useChatStore(s => s.isOpen);
  const close = useChatStore(s => s.close);
  const medium = useMediaQuery(`(min-width: ${breakpointMedium})`);
  const wide = useMediaQuery(`(min-width: ${breakpointWide})`);
  const { leftHanded } = useSettings();
  const noKey = useCoachStore(s => s.keyStatus === 'ready' && s.apiKey === null);
  // Opened with no key, the setup offer has been made: the button stays away from now on unless a key is added.
  React.useEffect(() => {
    if (isOpen && noKey) dismissCoachButton();
  }, [isOpen, noKey]);
  const wasOpen = React.useRef(false);
  React.useEffect(() => {
    if (isOpen) {
      wasOpen.current = true;
      return;
    }
    if (!wasOpen.current) return;
    wasOpen.current = false;
    const { opener } = chatStore.getState();
    // After the drawer has unmounted and released its focus trap.
    // With no key the title bar button that opened it is gone by now: focus the screen's heading instead.
    const timer = setTimeout(() => (opener && !opener.isConnected ? focusHeading() : opener?.focus()), 0);
    return () => clearTimeout(timer);
  }, [isOpen]);
  // Escape closes it wherever focus is: beside the content, or on the screen behind a side panel.
  React.useEffect(() => {
    if (!isOpen) return;
    const escape = (e: KeyboardEvent) => {
      if (e.key !== 'Escape' || e.defaultPrevented) return;
      // Escape that dismisses a menu, popover or dialog (in the chat or on the screen behind) is theirs, not ours.
      const layer =
        e.target instanceof Element ? e.target.closest('[role="dialog"],[role="menu"],[role="listbox"]') : null;
      if (layer && !layer.hasAttribute('data-surface')) return;
      close();
    };
    window.addEventListener('keydown', escape);
    return () => window.removeEventListener('keydown', escape);
  }, [isOpen, close]);
  const onOpenChange = React.useCallback(
    (_: unknown, data: { open: boolean }) => {
      if (!data.open) close();
    },
    [close],
  );
  return { isOpen, mode: surfaceMode({ medium, wide }), mirrored: leftHanded, close, onOpenChange };
}

/** Whether the panel is open beside the content, which then narrows. */
export function useChatInlineOpen(): boolean {
  const isOpen = useChatStore(s => s.isOpen);
  const wide = useMediaQuery(`(min-width: ${breakpointWide})`);
  return isOpen && wide;
}
