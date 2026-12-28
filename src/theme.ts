// The look of the page as a Fluent UI theme.
//
// Fluent UI components read every colour and font from the theme, so this file is
// the one place to restyle the page: green-tinted neutrals, one mint/teal accent, a tinted
// title band and the fonts (spec: docs/design/flows/README.md, Token plan). Every session uses the same theme.
import { createDarkTheme, createLightTheme } from '@fluentui/react-components';
import type { BrandVariants, Theme } from '@fluentui/react-components';

/** Headline font (session name, exercise names, weights). Body text uses Barlow. */
export const displayFont = '"Barlow Condensed", sans-serif';

/** The tile colours a session name can map to (spec, Icon tiles). The sessions no longer paint the theme. */
export type ColourName = 'red' | 'blue' | 'green' | 'yellow' | 'orange' | 'slate';

export const SESSION_COLOUR: Record<string, ColourName> = {
  'push a': 'blue',
  'pull a': 'red',
  'push b': 'green',
  'pull b': 'yellow',
  legs: 'orange',
  review: 'slate',
  'mock review': 'slate',
};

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

/** The token values of the look, for light and dark (spec, Token plan). `colorBrandBackground2` is the title band. */
const LIGHT = {
  colorNeutralBackground1: '#ffffff',
  colorNeutralBackground2: '#f4f9f7',
  colorNeutralBackground3: '#f4f9f7',
  colorNeutralBackground1Hover: '#eef6f3',
  colorNeutralBackground1Pressed: '#eef6f3',
  colorNeutralForeground1: '#10231e',
  colorNeutralForeground2: '#4a5e58',
  colorNeutralForeground3: '#566a64',
  colorNeutralStroke1: '#c3d3cd',
  colorNeutralStroke2: '#dfe9e5',
  colorBrandBackground: '#0b6e58',
  colorNeutralForegroundOnBrand: '#ffffff',
  colorBrandForeground1: '#0b6e58',
  colorBrandForegroundLink: '#0b6e58',
  colorStatusSuccessForeground1: '#1a7f37',
  colorStatusWarningForeground1: '#9a6700',
  colorStatusWarningBackground1: '#fff8c5',
  colorStatusDangerForeground1: '#a40e26',
  colorStatusDangerBackground1: '#ffebe9',
  colorNeutralBackgroundInverted: '#10231e',
  colorNeutralForegroundInverted: '#ffffff',
  colorStrokeFocus2: '#0969da',
  colorBrandBackground2: '#d6efe5',
  colorNeutralCardBackground: '#ffffff',
} satisfies Partial<Theme>;

const DARK = {
  colorNeutralBackground1: '#0b0f17',
  colorNeutralBackground2: '#070a10',
  colorNeutralBackground3: '#070a10',
  colorNeutralBackground1Hover: '#1c2436',
  colorNeutralBackground1Pressed: '#1c2436',
  // Fluent's #383838 is too light for the secondary text of a selected row (#985). Lighter than the hover colour,
  // so a hovered row never looks selected too.
  colorNeutralBackground1Selected: '#252e45',
  colorNeutralForeground1: '#eef1f7',
  colorNeutralForeground2: '#929bad',
  colorNeutralForeground3: '#858ea0',
  colorNeutralStroke1: '#3a4459',
  colorNeutralStroke2: '#252d3d',
  colorBrandBackground: '#43d3a4',
  colorNeutralForegroundOnBrand: '#06130e',
  colorBrandForeground1: '#43d3a4',
  colorBrandForegroundLink: '#43d3a4',
  colorStatusSuccessForeground1: '#3fb950',
  colorStatusWarningForeground1: '#d29922',
  colorStatusWarningBackground1: '#2b2111',
  colorStatusDangerForeground1: '#ffa198',
  colorStatusDangerBackground1: '#2d1214',
  colorNeutralBackgroundInverted: '#eef1f7',
  colorNeutralForegroundInverted: '#0b0f17',
  colorStrokeFocus2: '#4493f8',
  colorBrandBackground2: '#1b2742',
  colorBrandBackgroundHover: '#5bdcb2',
  colorBrandBackgroundPressed: '#36b78e',
  // The count badge's fill: it takes the same dark text as the mint buttons, so it is a light red.
  colorPaletteRedBackground3: '#ff8182',
  colorNeutralCardBackground: '#131926',
} satisfies Partial<Theme>;

/** The dark page background, also painted on `<html>` (`useSettingsStore`, `public/theme-init.js`) so no strip differs from the screens. */
export const DARK_PAGE_BACKGROUND = DARK.colorNeutralBackground1;

/** The app's Fluent theme: Fluent's light or dark theme from a ramp on the accent, the token values above and Barlow. */
export function appTheme(dark: boolean): Theme {
  const values = dark ? DARK : LIGHT;
  return {
    ...(dark ? createDarkTheme : createLightTheme)(brandRamp(values.colorBrandBackground)),
    ...values,
    fontFamilyBase: 'Barlow, system-ui, sans-serif',
  };
}

/** The theme for one session: the one app theme for every session (a session never repaints the title band). */
export function sessionTheme(_title: string | undefined, dark: boolean): Theme {
  return appTheme(dark);
}
