import { Dialog, DialogBody, DialogSurface, DialogTitle, OverlayDrawer } from '@fluentui/react-components';
import * as React from 'react';
import { createPortal } from 'react-dom';
import { ActionRow, type ActionRowProps } from '../ActionRow';
import { useMediaQuery } from '../ListDetail/useMediaQuery';
import { breakpointMedium } from '../tokens';
import { SheetContent } from './SheetContent';
import { useSheetStyles } from './useSheetStyles.styles';

export interface SheetProps {
  /** Whether the sheet is showing. */
  open: boolean;
  /** Called with the new value when the user dismisses it (backdrop, Escape). */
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
 * A bottom sheet under 600 px and a centred dialog from 600 px, with its buttons stuck to the bottom.
 * The children are rendered once into a host element that moves between the two surfaces, so what is typed in them
 * survives a resize across 600 px. Used by Train, filters and pickers.
 */
export function Sheet({ open, onOpenChange, title, children, actions, mirrored = false, className }: SheetProps) {
  const wide = useMediaQuery(`(min-width: ${breakpointMedium})`);
  const classes = useSheetStyles({ className });
  const [host] = React.useState(() => document.createElement('div'));
  const change = React.useCallback((_: unknown, data: { open: boolean }) => onOpenChange(data.open), [onOpenChange]);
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
          <DialogSurface className={classes.dialog}>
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
          className={classes.drawer}
        >
          <div className={classes.drawerBody}>{body}</div>
        </OverlayDrawer>
      )}
      {open ? createPortal(children, host) : null}
    </>
  );
}
