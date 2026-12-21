import { describe, expect, it } from 'vitest';
import { links } from './links';

describe('links', () => {
  it('are plain https pages on the Claude Console, so they open in the browser', () => {
    for (const href of Object.values(links)) {
      expect(new URL(href).protocol).toBe('https:');
      expect(new URL(href).hostname).toBe('platform.claude.com');
    }
  });
  it('are each a different page', () => {
    expect(new Set(Object.values(links)).size).toBe(Object.keys(links).length);
  });
});
