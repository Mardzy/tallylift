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
});
