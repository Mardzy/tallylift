import { Button, Toast, ToastTitle, ToastTrigger, useToastController } from '@fluentui/react-components';
import * as React from 'react';
import { TOASTER_ID } from '../toast';
import { strings } from './strings';
import { useToastContentStyles } from './useToastContentStyles.styles';

export interface ToastContentProps {
  text: string;
  /** A button such as Undo: it closes the toast, then runs. */
  action?: { label: string; run: () => void | Promise<void> } | undefined;
}

/** What `showToast()` puts in Fluent's Toaster: the text and, when there is one, an action. */
export function ToastContent({ text, action }: ToastContentProps) {
  const classes = useToastContentStyles();
  const run = React.useCallback(() => void action?.run(), [action]);
  const { dismissAllToasts } = useToastController(TOASTER_ID);
  // Fluent's toast traps Tab (WCAG 2.1.2): Tab from the last control closes the toast, and Fluent hands focus back to the page.
  const leave = React.useCallback(
    (e: React.KeyboardEvent) => {
      if (e.key !== 'Tab' || e.shiftKey) return;
      e.preventDefault();
      dismissAllToasts();
    },
    [dismissAllToasts],
  );
  return (
    <Toast role="status" aria-label={strings.notification}>
      <ToastTitle
        action={
          action ? (
            <ToastTrigger>
              <Button appearance="transparent" size="large" className={classes.action} onClick={run} onKeyDown={leave}>
                {action.label}
              </Button>
            </ToastTrigger>
          ) : null
        }
      >
        {text}
      </ToastTitle>
    </Toast>
  );
}
