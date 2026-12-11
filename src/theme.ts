// The look of the page as a Fluent UI theme.
//
// Fluent UI components read every colour and font from the theme, so this file is
// the one place to restyle the page: the fonts and the header colour for each session.
// Everything else uses Fluent's own light and dark colours.
import { createDarkTheme, createLightTheme } from "@fluentui/react-components";
import type { BrandVariants, Theme } from "@fluentui/react-components";

/** Headline font (session name, exercise names, weights). Body text uses Barlow. */
export const displayFont = '"Barlow Condensed", sans-serif';

/** Header colour by session (and for review pages). Change a colour here, or add a session (lower-case key). */
export interface SessionColour {
  /** Header background. */
  bg: string;
  /** Header text on that background. */
  ink: string;
}

export const COLOURS = {
  red: { bg: "#d7262d", ink: "#ffffff" },
  blue: { bg: "#1f5fd1", ink: "#ffffff" },
  green: { bg: "#1d7a46", ink: "#ffffff" },
  yellow: { bg: "#f2c21b", ink: "#141516" },
  orange: { bg: "#ea6a12", ink: "#ffffff" },
  slate: { bg: "#33404f", ink: "#ffffff" },
} satisfies Record<string, SessionColour>;

export type ColourName = keyof typeof COLOURS;
export const SESSION_COLOUR: Record<string, ColourName> = { "push a": "blue", "pull a": "red", "push b": "green", "pull b": "yellow", legs: "orange", review: "slate", "mock review": "slate" };

/** The header colours for a session name; unknown sessions get red. */
export function sessionColour(title: string | undefined): SessionColour {
  const name = SESSION_COLOUR[String(title).toLowerCase()];
  return name ? COLOURS[name] : COLOURS.red;
}

/** Fluent needs a 16-step brand ramp; mix the session colour with black and white. */
function brandRamp(hex: string): BrandVariants {
  const rgb = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
  const mix = (t: number): string => "#" + rgb.map((c) => Math.round(t < 0 ? c * (1 + t) : c + (255 - c) * t).toString(16).padStart(2, "0")).join("");
  const steps = [10, 20, 30, 40, 50, 60, 70, 80, 90, 100, 110, 120, 130, 140, 150, 160] as const;
  // step 80 is the colour itself
  return Object.fromEntries(steps.map((step, i) => [step, mix((i - 7) / 9)])) as unknown as BrandVariants;
}

/**
 * The Fluent theme for one session: Fluent's own light or dark theme, built from the
 * session colour, with Barlow as the font. The header band uses colorBrandBackground
 * and colorNeutralForegroundOnBrand (dark text on yellow).
 */
export function sessionTheme(title: string | undefined, dark: boolean): Theme {
  const accent = sessionColour(title);
  return {
    ...(dark ? createDarkTheme : createLightTheme)(brandRamp(accent.bg)),
    fontFamilyBase: "Barlow, system-ui, sans-serif",
    colorBrandBackground: accent.bg,
    colorNeutralForegroundOnBrand: accent.ink,
  };
}
