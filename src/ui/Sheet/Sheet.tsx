import { Dialog, DialogBody, DialogSurface, DialogTitle, OverlayDrawer } from '@fluentui/react-components';
import * as React from 'react';
import { createPortal } from 'react-dom';
import { ActionRow, type ActionRowProps } from '../ActionRow';
import { useMediaQuery } from '../ListDetail/useMediaQuery';
import { breakpointMedium } from '../tokens';
import { useBackToClose } from '../useBackToClose';
import { SheetContent } from './SheetContent';
import { useSheetStyles } from './useSheetStyles.styles';

export interface SheetProps {
  /** Whether the sheet is showing. */
  open: boolean;
  /** Called with the new value when the user dismisses it (backdrop, Escape, system Back). */
  onOpenChange: (open: boolean) => void;
  /** The heading, also the accessible name of the bottom sheet. */
  title: string;
  /** The content. Rendered once, so its state survives a resize. */
  children: React.ReactNode;
  /** The sticky buttons at the bottom: 12 px apart, 20 px below the content. */
  actions: Pick<ActionRowProps, 'primary' | 'secondary'>;
  /** Left-handed mode mirrors the buttons. */
  mirrored?: boolean;
  /** Extra classes, merged last so the caller wins. */
  className?: string;
}

/**
 * A ref callback that moves focus to the element when it mounts. Fluent's focus manager only exposes a modal surface
 * to assistive technology once focus is inside it, and the bottom drawer and the dialog do not always take focus by
 * themselves (#218). A child that took focus itself is left alone.
 */
function useFocusOnMount() {
  return React.useCallback((node: HTMLElement | null) => {
    if (!node) return;
    const frame = requestAnimationFrame(() => {
      if (!node.contains(document.activeElement)) node.focus({ preventScroll: true });
    });
    return () => cancelAnimationFrame(frame);
  }, []);
}

/**
 * Remembers what had focus when the sheet was asked to open, and gives focus back there when it closes. It reads the
 * focus while rendering because Fluent can move focus into the surface before any effect of ours runs.
 */
function useRestoreFocus(open: boolean) {
  const [before, setBefore] = React.useState<Element | null>(null);
  if (open && !before) setBefore(document.activeElement);
  if (!open && before) setBefore(null);
  React.useEffect(
    () => () => {
      if (before instanceof HTMLElement && before !== document.body && before.isConnected)
        before.focus({ preventScroll: true });
    },
    [before],
  );
}

/**
 * A bottom sheet under 600 px and a centred dialog from 600 px, with its buttons stuck to the bottom.
 * The children are rendered once into a host element that moves between the two surfaces, so what is typed in them
 * survives a resize across 600 px. Used by Train, filters and pickers.
 */
export function Sheet({ open, onOpenChange, title, children, actions, mirrored = false, className }: SheetProps) {
  const wide = useMediaQuery(`(min-width: ${breakpointMedium})`);
  const classes = useSheetStyles({ className });
  const [host] = React.useState(() => document.createElement('div'));
  const change = React.useCallback((_: unknown, data: { open: boolean }) => onOpenChange(data.open), [onOpenChange]);
  const focusSurface = useFocusOnMount();
  useRestoreFocus(open);
  const close = React.useCallback(() => onOpenChange(false), [onOpenChange]);
  useBackToClose(open, close);
  const body = (
    <>
      <h2 className={classes.title}>{title}</h2>
      <SheetContent host={host} className={classes.content} />
      <ActionRow {...actions} mirrored={mirrored} sticky />
    </>
  );
  return (
    <>
      {wide ? (
        <Dialog open={open} onOpenChange={change}>
          <DialogSurface className={classes.dialog} tabIndex={-1} ref={focusSurface}>
            <DialogBody className={classes.dialogBody}>
              <DialogTitle className={classes.dialogTitle}>{title}</DialogTitle>
              <SheetContent host={host} className={classes.content} />
              <ActionRow {...actions} mirrored={mirrored} sticky />
            </DialogBody>
          </DialogSurface>
        </Dialog>
      ) : (
        <OverlayDrawer
          open={open}
          onOpenChange={change}
          position="bottom"
          aria-label={title}
          tabIndex={-1}
          ref={focusSurface}
          className={classes.drawer}
        >
          <div className={classes.drawerBody}>{body}</div>
        </OverlayDrawer>
      )}
      {open ? createPortal(children, host) : null}
    </>
  );
}
