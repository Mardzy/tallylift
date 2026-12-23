import { makeStyles } from '@fluentui/react-components';

export const toasterClassNames = { root: 'tl-Toaster' };

export const useToasterStyles = makeStyles({
  // The toast is fixed to the window, outside the body's safe-area padding: it starts under the status bar.
  root: { marginTop: 'env(safe-area-inset-top)' },
});
