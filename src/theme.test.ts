import { describe, expect, it } from 'vitest';
import type { Theme } from '@fluentui/react-components';
import { COLOURS, SESSION_COLOUR, appTheme, sessionColour, sessionTheme } from './theme';

/** WCAG relative luminance of a #rrggbb colour. */
function luminance(hex: string): number {
  const channel = (i: number): number => {
    const c = parseInt(hex.slice(i, i + 2), 16) / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * channel(1) + 0.7152 * channel(3) + 0.0722 * channel(5);
}

/** WCAG contrast ratio of two #rrggbb colours. */
function contrast(a: string, b: string): number {
  const [la, lb] = [luminance(a), luminance(b)];
  return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05);
}

const EXPECTED: Record<'light' | 'dark', Partial<Record<keyof Theme, string>>> = {
  light: {
    colorNeutralBackground2: '#f6f8fa',
    colorNeutralBackground3: '#f6f8fa',
    colorNeutralBackground1: '#ffffff',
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
  },
  dark: {
    colorNeutralBackground2: '#010409',
    colorNeutralBackground3: '#010409',
    colorNeutralBackground1: '#0d1117',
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
  },
};

const MODES = [
  ['light', false],
  ['dark', true],
] as const;

/** Text and background token pairs that must reach 4.5:1 (spec, Token plan: Contrast). */
const TEXT_PAIRS: [keyof Theme, keyof Theme][] = [
  ...(['colorNeutralForeground1', 'colorNeutralForeground2', 'colorNeutralForeground3'] as const).flatMap(fg =>
    (['colorNeutralBackground1', 'colorNeutralBackground2', 'colorNeutralBackground1Hover'] as const).map(
      bg => [fg, bg] as [keyof Theme, keyof Theme],
    ),
  ),
  ['colorNeutralForegroundOnBrand', 'colorBrandBackground'],
  ['colorBrandForeground1', 'colorNeutralBackground1'],
  ['colorBrandForeground1', 'colorNeutralBackground2'],
  ['colorStatusSuccessForeground1', 'colorStatusSuccessBackground1'],
  ['colorStatusWarningForeground1', 'colorStatusWarningBackground1'],
  ['colorStatusDangerForeground1', 'colorStatusDangerBackground1'],
];

/** Icon tile and glyph token pairs that must reach 3:1 (spec, Icon tiles). */
const TILE_PAIRS: [keyof Theme, keyof Theme][] = [
  ...(['Red', 'Blue', 'Green', 'DarkOrange', 'Purple', 'Steel', 'Pink', 'Teal'] as const).map(
    name => [`colorPalette${name}BorderActive`, 'colorNeutralForegroundInverted'] as [keyof Theme, keyof Theme],
  ),
  ['colorPaletteMarigoldBorderActive', 'colorNeutralForeground1Static'],
];

describe.each(MODES)('appTheme (%s)', (mode, dark) => {
  const theme = appTheme(dark);

  it.each(Object.entries(EXPECTED[mode]))('sets %s to %s', (token, value) => {
    expect(theme[token as keyof Theme]).toBe(value);
  });

  it('keeps Barlow as the base font', () => {
    expect(theme.fontFamilyBase).toBe('Barlow, system-ui, sans-serif');
  });

  it.each(TEXT_PAIRS)('%s on %s reaches 4.5:1', (fg, bg) => {
    expect(contrast(String(theme[fg]), String(theme[bg]))).toBeGreaterThanOrEqual(4.5);
  });

  it.each(TILE_PAIRS)('tile %s with glyph %s reaches 3:1', (tile, glyph) => {
    expect(contrast(String(theme[tile]), String(theme[glyph]))).toBeGreaterThanOrEqual(3);
  });
});

/** Every session name the app knows, plus an unknown one. */
const SESSIONS = [...Object.keys(SESSION_COLOUR), 'Some one-off', undefined];

describe('sessionTheme', () => {
  it.each(MODES)('gives every session the one app theme (%s)', (_mode, dark) => {
    for (const title of ['Push A', 'Legs', undefined]) {
      expect(sessionTheme(title, dark)).toEqual(appTheme(dark));
    }
  });

  // These replace the contrast checks the e2e specs used to read from computed styles (#135).
  describe.each(MODES)('contrast (%s)', (_mode, dark) => {
    it.each(SESSIONS)('heading text on a card reaches 7:1 (%s)', title => {
      const t = sessionTheme(title, dark);
      for (const card of [t.colorNeutralBackground1, t.colorNeutralBackground2]) {
        expect(contrast(t.colorNeutralForeground1, card)).toBeGreaterThanOrEqual(7);
      }
    });

    it.each(SESSIONS)('white on the session colour reaches 4.5:1 (%s)', title => {
      const t = sessionTheme(title, dark);
      expect(t.colorNeutralForegroundOnBrand).toBe('#ffffff');
      expect(contrast('#ffffff', t.colorBrandBackground)).toBeGreaterThanOrEqual(4.5);
    });

    it.each(SESSIONS)('success text (a logged set) on a card reaches 4.5:1 (%s)', title => {
      const t = sessionTheme(title, dark);
      expect(contrast(t.colorStatusSuccessForeground1, t.colorNeutralBackground1)).toBeGreaterThanOrEqual(4.5);
    });
  });
});

describe('sessionColour', () => {
  it('gives Pull A the red', () => {
    expect(sessionColour('Pull A')).toEqual(COLOURS.red);
    expect(sessionColour('pull a')).toEqual(COLOURS.red);
  });

  it('falls back to red for an unknown session', () => {
    expect(sessionColour('Some one-off')).toEqual(COLOURS.red);
    expect(sessionColour(undefined)).toEqual(COLOURS.red);
  });
});
