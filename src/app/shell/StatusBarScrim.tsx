import { FluentProvider } from '@fluentui/react-components';
import { appTheme } from '../../theme';
import useDarkMode from '../../useDarkMode';
import { useStatusBarScrimStyles } from './useStatusBarScrimStyles.styles';

/**
 * An opaque strip behind the Android status bar: the page is edge to edge, so scrolled content would run under the clock.
 * Mounted once for the whole app (the first-run screens and the crash screen too), with its own provider for the colour.
 */
export function StatusBarScrim() {
  const classes = useStatusBarScrimStyles();
  return (
    <FluentProvider theme={appTheme(useDarkMode())} className={classes.provider}>
      <div className={classes.scrim} aria-hidden="true" />
    </FluentProvider>
  );
}
