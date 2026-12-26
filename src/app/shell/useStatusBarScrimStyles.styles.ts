import { makeResetStyles, tokens } from '@fluentui/react-components';

/** Above every screen, sheet and drawer, so nothing scrolls under the clock and icons. */
const statusBarLayer = 1000000;

const useProviderBaseClassName = makeResetStyles({ display: 'contents' });

const useScrimBaseClassName = makeResetStyles({
  position: 'fixed',
  top: tokens.spacingVerticalNone,
  insetInline: tokens.spacingHorizontalNone,
  height: 'env(safe-area-inset-top)',
  // The title band's colour, so the band runs up behind the clock.
  backgroundColor: tokens.colorBrandBackground2,
  zIndex: statusBarLayer,
  pointerEvents: 'none',
});

export function useStatusBarScrimStyles(): { provider: string; scrim: string } {
  return { provider: useProviderBaseClassName(), scrim: `tl-Shell__statusScrim ${useScrimBaseClassName()}` };
}
