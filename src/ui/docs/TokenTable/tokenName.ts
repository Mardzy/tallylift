/** The token name inside a CSS variable reference: `var(--colorNeutralBackground1)` gives `colorNeutralBackground1`. */
export function tokenName(cssValue: string): string {
  const match = /^var\(--([\w-]+)\)$/.exec(cssValue.trim());
  return match?.[1] ?? cssValue;
}
