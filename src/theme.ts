// The look of the page as a Fluent UI theme.
//
// Fluent UI components read every colour and font from the theme, so this file is
// the one place to restyle the page: GitHub-style neutrals, one red accent and the
// fonts (spec: docs/design/flows/README.md, Token plan). Every session uses the same theme.
import { createDarkTheme, createLightTheme } from '@fluentui/react-components';
import type { BrandVariants, Theme } from '@fluentui/react-components';

/** Headline font (session name, exercise names, weights). Body text uses Barlow. */
export const displayFont = '"Barlow Condensed", sans-serif';

/** A session's colour pair (and for review pages). Change a colour here, or add a session (lower-case key). */
export interface SessionColour {
  /** Background. */
  bg: string;
  /** Text on that background. */
  ink: string;
}

/** Session colours. They no longer paint the theme; they become icon-tile colours (spec, Icon tiles). */
export const COLOURS = {
  red: { bg: '#d7262d', ink: '#ffffff' },
  blue: { bg: '#1f5fd1', ink: '#ffffff' },
  green: { bg: '#1d7a46', ink: '#ffffff' },
  yellow: { bg: '#f2c21b', ink: '#141516' },
  orange: { bg: '#ea6a12', ink: '#ffffff' },
  slate: { bg: '#33404f', ink: '#ffffff' },
} satisfies Record<string, SessionColour>;

export type ColourName = keyof typeof COLOURS;
export const SESSION_COLOUR: Record<string, ColourName> = {
  'push a': 'blue',
  'pull a': 'red',
  'push b': 'green',
  'pull b': 'yellow',
  legs: 'orange',
  review: 'slate',
  'mock review': 'slate',
};

/** The colours for a session name; unknown sessions get red. */
export function sessionColour(title: string | undefined): SessionColour {
  const name = SESSION_COLOUR[String(title).toLowerCase()];
  return name ? COLOURS[name] : COLOURS.red;
}

/** Fluent needs a 16-step brand ramp; mix the accent with black and white. */
function brandRamp(hex: string): BrandVariants {
  const rgb = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16));
  const mix = (t: number): string =>
    '#' +
    rgb
      .map(c =>
        Math.round(t < 0 ? c * (1 + t) : c + (255 - c) * t)
          .toString(16)
          .padStart(2, '0'),
      )
      .join('');
  const steps = [10, 20, 30, 40, 50, 60, 70, 80, 90, 100, 110, 120, 130, 140, 150, 160] as const;
  // step 80 is the colour itself
  return Object.fromEntries(steps.map((step, i) => [step, mix((i - 7) / 9)])) as unknown as BrandVariants;
}

/** The token values that make the GitHub-style look, for light and dark (spec, Token plan). */
const LIGHT = {
  colorNeutralBackground1: '#ffffff',
  colorNeutralBackground2: '#f6f8fa',
  colorNeutralBackground3: '#f6f8fa',
  colorNeutralBackground1Hover: '#f0f3f6',
  colorNeutralBackground1Pressed: '#f0f3f6',
  colorNeutralForeground1: '#1f2328',
  colorNeutralForeground2: '#59636e',
  colorNeutralForeground3: '#656d76',
  colorNeutralStroke1: '#c8d1da',
  colorNeutralStroke2: '#e1e6eb',
  colorBrandBackground: '#c21f26',
  colorNeutralForegroundOnBrand: '#ffffff',
  colorBrandForeground1: '#b41c22',
  colorBrandForegroundLink: '#b41c22',
  colorStatusSuccessForeground1: '#1a7f37',
  colorStatusWarningForeground1: '#9a6700',
  colorStatusWarningBackground1: '#fff8c5',
  colorStatusDangerForeground1: '#a40e26',
  colorStatusDangerBackground1: '#ffebe9',
  colorNeutralBackgroundInverted: '#1f2328',
  colorNeutralForegroundInverted: '#ffffff',
  colorStrokeFocus2: '#0969da',
} satisfies Partial<Theme>;

const DARK = {
  colorNeutralBackground1: '#0d1117',
  colorNeutralBackground2: '#010409',
  colorNeutralBackground3: '#010409',
  colorNeutralBackground1Hover: '#161b22',
  colorNeutralBackground1Pressed: '#161b22',
  colorNeutralForeground1: '#f0f6fc',
  colorNeutralForeground2: '#9198a1',
  colorNeutralForeground3: '#7d8590',
  colorNeutralStroke1: '#3d444d',
  colorNeutralStroke2: '#262c36',
  colorBrandBackground: '#c9302c',
  colorNeutralForegroundOnBrand: '#ffffff',
  colorBrandForeground1: '#ff8182',
  colorBrandForegroundLink: '#ff8182',
  colorStatusSuccessForeground1: '#3fb950',
  colorStatusWarningForeground1: '#d29922',
  colorStatusWarningBackground1: '#2b2111',
  colorStatusDangerForeground1: '#ffa198',
  colorStatusDangerBackground1: '#2d1214',
  colorNeutralBackgroundInverted: '#f0f6fc',
  colorNeutralForegroundInverted: '#0d1117',
  colorStrokeFocus2: '#4493f8',
} satisfies Partial<Theme>;

/** The app's Fluent theme: Fluent's light or dark theme from a ramp on the accent, the token values above and Barlow. */
export function appTheme(dark: boolean): Theme {
  const values = dark ? DARK : LIGHT;
  return {
    ...(dark ? createDarkTheme : createLightTheme)(brandRamp(values.colorBrandBackground)),
    ...values,
    fontFamilyBase: 'Barlow, system-ui, sans-serif',
  };
}

/** The theme for one session: the one app theme for every session (the coloured header band is gone). */
export function sessionTheme(_title: string | undefined, dark: boolean): Theme {
  return appTheme(dark);
}
