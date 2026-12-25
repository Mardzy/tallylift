import { Dialog, DialogBody, DialogSurface } from '@fluentui/react-components';
import * as React from 'react';
import { Button } from '../Button';
import { useBackToClose } from '../useBackToClose';
import { CloseGlyph } from './CloseGlyph';
import { usePeekStyles } from './usePeekStyles.styles';
import { useSwipeToClose } from './useSwipeToClose';

export interface PeekProps {
  /** Whether the peek is showing. */
  open: boolean;
  /** Called with `false` when the person closes it: the X, a swipe, Escape, the backdrop or the system Back. */
  onOpenChange: (open: boolean) => void;
  /** The heading and the accessible name. */
  title: string;
  /** The accessible name of the X button. */
  closeLabel: string;
  /** Icon buttons before the X, such as Edit. */
  actions?: React.ReactNode;
  /** Left-handed mode puts the X on the left. */
  mirrored?: boolean;
  children: React.ReactNode;
  className?: string;
}

/**
 * A look at something over the screen the person is on, with no navigation: a bottom sheet under 600 px and a centred
 * dialog from 600 px. The screen behind keeps its state. It closes with the X, a swipe down (from the top of its
 * content) or left, Escape, a tap outside, or the system Back.
 */
export function Peek({
  open,
  onOpenChange,
  title,
  closeLabel,
  actions,
  mirrored = false,
  children,
  className,
}: PeekProps) {
  const classes = usePeekStyles({ mirrored, className });
  const close = React.useCallback(() => onOpenChange(false), [onOpenChange]);
  const change = React.useCallback((_: unknown, data: { open: boolean }) => onOpenChange(data.open), [onOpenChange]);
  const swipe = useSwipeToClose(close);
  useBackToClose(open, close);
  return (
    <Dialog open={open} onOpenChange={change} modalType="modal">
      <DialogSurface className={classes.surface} aria-label={title} {...swipe}>
        <DialogBody className={classes.body}>
          <div className={classes.header}>
            <h2 className={classes.title}>{title}</h2>
            {actions}
            <Button appearance="subtle" aria-label={closeLabel} icon={<CloseGlyph />} onClick={close} />
          </div>
          <div className={classes.content}>{children}</div>
        </DialogBody>
      </DialogSurface>
    </Dialog>
  );
}
