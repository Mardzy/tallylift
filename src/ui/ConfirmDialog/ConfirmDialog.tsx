import { Body1, Dialog, DialogBody, DialogContent, DialogSurface, DialogTitle } from '@fluentui/react-components';
import * as React from 'react';
import { ActionRow } from '../ActionRow';
import { Button } from '../Button';
import { DangerIcon } from './DangerIcon';
import { useConfirmDialogStyles } from './useConfirmDialogStyles.styles';

export interface ConfirmDialogProps {
  open: boolean;
  title: string;
  text: string;
  cancelLabel: string;
  confirmLabel: string;
  onConfirm: () => void;
  onCancel: () => void;
  /** For something that can't be undone: a danger icon and outline on the confirm button, never the accent fill. */
  danger?: boolean;
  mirrored?: boolean;
  className?: string;
}

/** Asks before something is done: a title, what will happen, Cancel and the confirm button. */
export function ConfirmDialog({
  open,
  title,
  text,
  cancelLabel,
  confirmLabel,
  onConfirm,
  onCancel,
  danger = false,
  mirrored = false,
  className,
}: ConfirmDialogProps) {
  const classes = useConfirmDialogStyles({ className });
  const onOpenChange = React.useCallback((_: unknown, data: { open: boolean }) => !data.open && onCancel(), [onCancel]);
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogSurface className={classes.surface}>
        <DialogBody className={classes.body}>
          <DialogTitle>{title}</DialogTitle>
          <DialogContent>
            <Body1>{text}</Body1>
          </DialogContent>
          <ActionRow
            mirrored={mirrored}
            secondary={<Button onClick={onCancel}>{cancelLabel}</Button>}
            primary={
              <Button
                appearance={danger ? 'outline' : 'primary'}
                {...(danger && { icon: <DangerIcon />, className: classes.danger })}
                onClick={onConfirm}
              >
                {confirmLabel}
              </Button>
            }
          />
        </DialogBody>
      </DialogSurface>
    </Dialog>
  );
}
