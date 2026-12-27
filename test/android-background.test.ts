// The window behind the Android WebView shows around the keyboard and the system bars, so it is the page's colour (#939).
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { DARK_PAGE_BACKGROUND } from '../src/theme';

const activity = readFileSync(
  resolve(import.meta.dirname, '../src-tauri/gen/android/app/src/main/java/app/tallylift/MainActivity.kt'),
  'utf8',
);

describe('MainActivity window background', () => {
  it('is the dark page background', () => {
    const colour = /DARK_BACKGROUND = Color\.parseColor\("(#[0-9a-fA-F]{6})"\)/.exec(activity)?.[1];
    expect(colour?.toLowerCase()).toBe(DARK_PAGE_BACKGROUND.toLowerCase());
  });
});
