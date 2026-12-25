import { Body1, Dialog, DialogBody, DialogContent, DialogSurface, DialogTitle } from '@fluentui/react-components';
import * as React from 'react';
import { ActionRow } from '../ActionRow';
import { Button } from '../Button';
import { useBackToClose } from '../useBackToClose';
import { DangerIcon } from './DangerIcon';
import { useRestoreFocus } from './useRestoreFocus';
import { useConfirmDialogStyles } from './useConfirmDialogStyles.styles';

export interface ConfirmDialogProps {
  /** Whether the dialog is showing. */
  open: boolean;
  /** The question, as a short heading. */
  title: string;
  /** What will happen if the user confirms. */
  text: string;
  /** Text of the Cancel button. */
  cancelLabel: string;
  /** Text of the confirm button: the verb, such as Delete. */
  confirmLabel: string;
  /** The confirm button was pressed. */
  onConfirm: () => void;
  /** Cancel, Escape, the backdrop or system Back. */
  onCancel: () => void;
  /** For something that can't be undone: a danger icon and outline on the confirm button, never the accent fill. */
  danger?: boolean;
  /**
   * Whether the system Back cancels the dialog (default). Turn it off where Back is already handled, such as the
   * unsaved-changes guard, which owns the history entries itself.
   */
  closeOnBack?: boolean;
  /** Left-handed mode mirrors the buttons. */
  mirrored?: boolean;
  /** Extra classes, merged last so the caller wins. */
  className?: string;
}

/** Asks before something is done: a title, what will happen, Cancel and the confirm button. Used before every destructive action. */
export function ConfirmDialog({
  open,
  title,
  text,
  cancelLabel,
  confirmLabel,
  onConfirm,
  onCancel,
  danger = false,
  closeOnBack = true,
  mirrored = false,
  className,
}: ConfirmDialogProps) {
  const classes = useConfirmDialogStyles({ className });
  const onOpenChange = React.useCallback((_: unknown, data: { open: boolean }) => !data.open && onCancel(), [onCancel]);
  useBackToClose(open && closeOnBack, onCancel);
  useRestoreFocus(open);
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
