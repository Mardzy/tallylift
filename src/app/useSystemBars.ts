import * as React from 'react';
import useDarkMode from '../useDarkMode';
import { syncSystemBars } from './systemBars';

/** Keeps the Android status and navigation bars in step with the app's theme, on start and on every change. */
export function useSystemBars(): void {
  const dark = useDarkMode();
  React.useEffect(() => syncSystemBars(dark, window.TallyLiftSystemBars), [dark]);
}
