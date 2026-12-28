import { describe, expect, it } from 'vitest';
import type { Theme } from '@fluentui/react-components';
import { appTheme, sessionTheme } from './theme';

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
    colorNeutralBackground2: '#f4f9f7',
    colorNeutralBackground3: '#f4f9f7',
    colorNeutralBackground1: '#ffffff',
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
  },
  dark: {
    colorNeutralBackground2: '#070a10',
    colorNeutralBackground3: '#070a10',
    colorNeutralBackground1: '#0b0f17',
    colorNeutralBackground1Hover: '#1c2436',
    colorNeutralBackground1Pressed: '#1c2436',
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
    colorNeutralCardBackground: '#131926',
  },
};

const MODES = [
  ['light', false],
  ['dark', true],
] as const;

/** Text and background token pairs that must reach 4.5:1 (spec, Token plan: Contrast). */
const TEXT_PAIRS: [keyof Theme, keyof Theme][] = [
  ...(['colorNeutralForeground1', 'colorNeutralForeground2', 'colorNeutralForeground3'] as const).flatMap(fg =>
    (
      [
        'colorNeutralBackground1',
        'colorNeutralBackground2',
        'colorNeutralBackground1Hover',
        'colorNeutralCardBackground',
      ] as const
    ).map(bg => [fg, bg] as [keyof Theme, keyof Theme]),
  ),
  // A selected row or day. Its only Foreground3 is a glyph (the chevron, the activity dot), checked at 3:1 below.
  ['colorNeutralForeground1', 'colorNeutralBackground1Selected'],
  ['colorNeutralForeground2', 'colorNeutralBackground1Selected'],
  ['colorNeutralForegroundOnBrand', 'colorBrandBackground'],
  ['colorNeutralForegroundOnBrand', 'colorBrandBackgroundHover'],
  ['colorNeutralForegroundOnBrand', 'colorBrandBackgroundPressed'],
  ['colorNeutralForeground1', 'colorBrandBackground2'],
  ['colorBrandForeground1', 'colorBrandBackground2'],
  // The count badge (Fluent's filled danger badge).
  ['colorNeutralForegroundOnBrand', 'colorPaletteRedBackground3'],
  ['colorBrandForeground1', 'colorNeutralBackground1'],
  ['colorBrandForeground1', 'colorNeutralBackground2'],
  ['colorBrandForeground1', 'colorNeutralCardBackground'],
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

  it('keeps a glyph on the selected background at 3:1', () => {
    expect(
      contrast(String(theme.colorNeutralForeground3), String(theme.colorNeutralBackground1Selected)),
    ).toBeGreaterThanOrEqual(3);
  });

  it('tells a selected row from a hovered one', () => {
    expect(theme.colorNeutralBackground1Selected).not.toBe(theme.colorNeutralBackground1Hover);
  });

  it.each(TILE_PAIRS)('tile %s with glyph %s reaches 3:1', (tile, glyph) => {
    expect(contrast(String(theme[tile]), String(theme[glyph]))).toBeGreaterThanOrEqual(3);
  });
});

describe('sessionTheme', () => {
  it.each(MODES)('gives every session the one app theme (%s)', (_mode, dark) => {
    for (const title of ['Push A', 'Legs', undefined]) {
      expect(sessionTheme(title, dark)).toEqual(appTheme(dark));
    }
  });

  // These replace the contrast checks the e2e specs used to read from computed styles (#135). Every session gets
  // the same theme (above), so one session stands for all.
  describe.each(MODES)('contrast (%s)', (_mode, dark) => {
    const t = sessionTheme('Pull A', dark);

    it('heading text on a card reaches 7:1', () => {
      for (const card of [t.colorNeutralBackground1, t.colorNeutralBackground2]) {
        expect(contrast(t.colorNeutralForeground1, card)).toBeGreaterThanOrEqual(7);
      }
    });

    it('text on the accent reaches 4.5:1', () => {
      expect(contrast(t.colorNeutralForegroundOnBrand, t.colorBrandBackground)).toBeGreaterThanOrEqual(4.5);
    });

    it('success text (a logged set) on a card reaches 4.5:1', () => {
      expect(contrast(t.colorStatusSuccessForeground1, t.colorNeutralBackground1)).toBeGreaterThanOrEqual(4.5);
    });
  });
});
