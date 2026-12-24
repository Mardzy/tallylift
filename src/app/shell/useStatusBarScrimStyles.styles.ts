import { makeResetStyles, tokens } from '@fluentui/react-components';

/** Above every screen, sheet and drawer, so nothing scrolls under the clock and icons. */
const statusBarLayer = 1000000;

const useScrimBaseClassName = makeResetStyles({
  position: 'fixed',
  top: tokens.spacingVerticalNone,
  insetInline: tokens.spacingHorizontalNone,
  height: 'env(safe-area-inset-top)',
  backgroundColor: tokens.colorNeutralBackground1,
  zIndex: statusBarLayer,
  pointerEvents: 'none',
});

export const statusBarScrimClassName = 'tl-Shell__statusScrim';

export function useStatusBarScrimStyles(): string {
  return `${statusBarScrimClassName} ${useScrimBaseClassName()}`;
}
