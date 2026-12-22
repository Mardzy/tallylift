import { useThemeClassName } from '@fluentui/react-components';
import * as React from 'react';

/** The name of the custom property that carries the token being read. */
export const probeProperty = '--tl-token-probe';

/**
 * Reads what a CSS value (a Fluent token reference such as `var(--colorNeutralBackground1)`, or a plain length)
 * computes to under the theme the element sits in. Returns `''` until the element is mounted.
 * It reads again when the theme changes, so the toolbar's light and dark show their own values.
 */
export function useResolvedValue<T extends HTMLElement>(cssValue: string) {
  const ref = React.useRef<T>(null);
  const themeClass = useThemeClassName();
  const [resolved, setResolved] = React.useState('');
  React.useLayoutEffect(() => {
    const element = ref.current;
    if (!element) return;
    element.style.setProperty(probeProperty, cssValue);
    setResolved(getComputedStyle(element).getPropertyValue(probeProperty).trim());
  }, [cssValue, themeClass]);
  return { ref, resolved };
}
