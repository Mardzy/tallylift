import type * as React from 'react';
import { useActionRowStyles } from './useActionRowStyles.styles';

export interface ActionRowProps {
  /** The one main button. Visually first when the row stacks. */
  primary: React.ReactNode;
  /** Other buttons, before the primary. Under 420 px they sit beneath it as text buttons. */
  secondary?: React.ReactNode;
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
export function ActionRow({ primary, secondary, mirrored = false, sticky = false, className }: ActionRowProps) {
  const classes = useActionRowStyles({ mirrored, sticky, className });
  return (
    <div className={classes.root}>
      {secondary}
      {primary}
    </div>
  );
}
