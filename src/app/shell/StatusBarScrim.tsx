import { useStatusBarScrimStyles } from './useStatusBarScrimStyles.styles';

/** An opaque strip behind the Android status bar: the page is edge to edge, so scrolled content would run under the clock. */
export function StatusBarScrim() {
  return <div className={useStatusBarScrimStyles()} aria-hidden="true" />;
}
