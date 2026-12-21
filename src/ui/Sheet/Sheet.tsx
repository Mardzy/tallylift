import { Dialog, DialogBody, DialogSurface, DialogTitle, OverlayDrawer } from '@fluentui/react-components';
import * as React from 'react';
import { ActionRow, type ActionRowProps } from '../ActionRow';
import { useMediaQuery } from '../ListDetail/useMediaQuery';
import { breakpointMedium } from '../tokens';
import { useSheetStyles } from './useSheetStyles.styles';

export interface SheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  children: React.ReactNode;
  /** The sticky buttons at the bottom. */
  actions: Pick<ActionRowProps, 'primary' | 'secondary'>;
  /** Left-handed mode mirrors the buttons. */
  mirrored?: boolean;
  className?: string;
}

/** A bottom sheet under 600 px and a centred dialog from 600 px, with its buttons stuck to the bottom. */
export function Sheet({ open, onOpenChange, title, children, actions, mirrored = false, className }: SheetProps) {
  const wide = useMediaQuery(`(min-width: ${breakpointMedium})`);
  const classes = useSheetStyles({ className });
  const change = React.useCallback((_: unknown, data: { open: boolean }) => onOpenChange(data.open), [onOpenChange]);
  const body = (
    <>
      <h2 className={classes.title}>{title}</h2>
      <div className={classes.content}>{children}</div>
      <ActionRow {...actions} mirrored={mirrored} sticky />
    </>
  );
  if (wide) {
    return (
      <Dialog open={open} onOpenChange={change}>
        <DialogSurface className={classes.dialog}>
          <DialogBody className={classes.body}>
            <DialogTitle className={classes.dialogTitle}>{title}</DialogTitle>
            <div className={classes.content}>{children}</div>
            <ActionRow {...actions} mirrored={mirrored} sticky />
          </DialogBody>
        </DialogSurface>
      </Dialog>
    );
  }
  return (
    <OverlayDrawer open={open} onOpenChange={change} position="bottom" aria-label={title} className={classes.drawer}>
      <div className={classes.body}>{body}</div>
    </OverlayDrawer>
  );
}
