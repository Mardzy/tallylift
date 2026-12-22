import { describe, expect, it } from 'vitest';
import * as t from './tokens';

describe('tokens', () => {
  it('names the sizes the restyle spec gives', () => {
    expect([t.tapTarget, t.buttonHeight, t.bottomBarHeight, t.railWidth, t.sidebarWidth].join()).toBe(
      '48px,48px,56px,80px,240px',
    );
    expect([t.breakpointMedium, t.breakpointLarge, t.contentMaxWidth, t.compactActionRowMax].join()).toBe(
      '600px,1024px,720px,420px',
    );
    expect([t.breakpointWide, t.chatPanelWidth].join()).toBe('1440px,400px');
    expect([t.iconTileSize, t.listPaneWidth, t.detailMaxWidth].join()).toBe('32px,360px,960px');
  });

  it('has nine tile colours, each with a glyph colour', () => {
    expect(t.ICON_TILE_COLOURS).toEqual([
      'red',
      'blue',
      'green',
      'orange',
      'purple',
      'yellow',
      'slate',
      'pink',
      'teal',
    ]);
    expect(Object.keys(t.iconTileGlyphs)).toEqual(t.ICON_TILE_COLOURS);
  });

  it('uses the dark glyph only on yellow', () => {
    const dark = t.ICON_TILE_COLOURS.filter(c => t.iconTileGlyphs[c] === t.iconTileGlyphs.yellow);
    expect(dark).toEqual(['yellow']);
  });

  it('uses the Fluent palette border tokens for the tiles', () => {
    expect(t.iconTileColours.orange).toContain('colorPaletteDarkOrangeBorderActive');
    expect(t.iconTileColours.yellow).toContain('colorPaletteMarigoldBorderActive');
    expect(t.iconTileColours.slate).toContain('colorPaletteSteelBorderActive');
  });
});
