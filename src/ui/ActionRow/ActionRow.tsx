import type * as React from 'react';
import { useActionRowStyles } from './useActionRowStyles.styles';

export interface ActionRowProps {
  /** The one main button. Visually first when the row stacks. */
  primary: React.ReactNode;
  /** Other buttons, before the primary. Under 420 px they sit beneath it as text buttons. */
  secondary?: React.ReactNode;
  /** Reading order is the primary, then the secondary. Under 420 px the secondary sits beneath the primary, in the same order as it is read. */
  secondaryAfter?: boolean;
  /** Left-handed mode: the row mirrors. */
  mirrored?: boolean;
  /** Sticks to the bottom of its scroll container, for sheets and dialogs. */
  sticky?: boolean;
  /** Extra class for the row, joined last so it wins. */
  className?: string;
}

/**
 * Lays out buttons: 12 px between them, 20 px above the row, wrapping when labels are long.
 * Used by every form, sheet and dialog.
 */
export function ActionRow({
  primary,
  secondary,
  mirrored = false,
  secondaryAfter = false,
  sticky = false,
  className,
}: ActionRowProps) {
  const classes = useActionRowStyles({ mirrored, sticky, secondaryAfter, className });
  return (
    <div className={classes.root}>
      {secondaryAfter ? primary : secondary}
      {secondaryAfter ? secondary : primary}
    </div>
  );
}
