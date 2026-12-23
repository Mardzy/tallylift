import { FluentProvider } from '@fluentui/react-components';
import type * as React from 'react';
import { appTheme } from '../../theme';
import { useSetupFrameGlobalStyles, useSetupFrameStyles } from './useSetupFrameStyles.styles';

/**
 * The theme and the page colours for the welcome screen, which sits outside the app shell until the first run is
 * rebuilt (#90). Inside the shell the screens already have both.
 */
export function SetupFrame({ dark, children }: { dark: boolean; children: React.ReactNode }) {
  useSetupFrameGlobalStyles();
  const classes = useSetupFrameStyles({});
  return (
    <FluentProvider theme={appTheme(dark)}>
      {/* The layout class sits on this div, not the provider: Fluent copies the provider's class onto every popup's portal. */}
      <div className={classes.root}>
        <div className={classes.column}>{children}</div>
      </div>
    </FluentProvider>
  );
}
