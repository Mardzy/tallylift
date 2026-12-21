import { Button, Toast, ToastTitle, ToastTrigger } from '@fluentui/react-components';
import * as React from 'react';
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
  return (
    <Toast role="status" aria-label={strings.notification}>
      <ToastTitle
        action={
          action ? (
            <ToastTrigger>
              <Button appearance="transparent" size="large" className={classes.action} onClick={run}>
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
