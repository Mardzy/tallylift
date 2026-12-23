import { FluentProvider } from '@fluentui/react-components';
import type * as React from 'react';
import { appTheme } from '../../theme';
import { useFirstRunContext } from './firstRunContext';
import { useFirstRunGlobalStyles, useFirstRunStyles } from './useFirstRunStyles.styles';

/** The theme and the page colours for the welcome screens, which sit outside the app shell. */
export function FirstRunFrame({ children }: { children: React.ReactNode }) {
  const dark = useFirstRunContext(s => s.dark);
  const mirrored = useFirstRunContext(s => s.mirrored);
  useFirstRunGlobalStyles();
  const classes = useFirstRunStyles({ mirrored });
  return (
    <FluentProvider theme={appTheme(dark)}>
      {/* The layout class sits on this div, not the provider: Fluent copies the provider's class onto every popup's portal. */}
      <div className={classes.root}>
        <main className={classes.column}>{children}</main>
      </div>
    </FluentProvider>
  );
}
