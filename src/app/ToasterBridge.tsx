import { mergeClasses, Toaster, useToastController } from '@fluentui/react-components';
import * as React from 'react';
import { registerToaster, TOASTER_ID } from '../toast';
import { toastTopOffset } from '../ui';
import { toasterClassNames, useToasterStyles } from './useToasterStyles.styles';

/** Fluent's Toaster, at the top of the screen below the title bar, and the hand-over that lets `showToast()` reach it from anywhere. */
export function ToasterBridge() {
  const { dispatchToast, updateToast, dismissAllToasts } = useToastController(TOASTER_ID);
  React.useEffect(() => {
    registerToaster({ dispatchToast, updateToast, dismissAllToasts });
    return () => registerToaster(null);
  }, [dispatchToast, updateToast, dismissAllToasts]);
  const classes = useToasterStyles();
  return (
    <Toaster
      toasterId={TOASTER_ID}
      position="top"
      offset={{ vertical: toastTopOffset }}
      className={mergeClasses(toasterClassNames.root, classes.root)}
    />
  );
}
