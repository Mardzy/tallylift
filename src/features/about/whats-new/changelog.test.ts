import { describe, expect, it } from 'vitest';
import { parseChangelog } from './changelog';

const TEXT = `# Changelog

Intro text that is not a release.

## 0.6.0 - 2026-12-26

### New

- Swipe a set to delete it.

### Fixes

- The timer no longer jumps.

## 0.5.0 - 2026-12-01

### New

- Dark mode.
`;

describe('parseChangelog', () => {
  it('reads releases in order with each change and its heading', () => {
    expect(parseChangelog(TEXT)).toEqual([
      {
        version: '0.6.0',
        date: '2026-12-26',
        entries: [
          { group: 'New', text: 'Swipe a set to delete it.' },
          { group: 'Fixes', text: 'The timer no longer jumps.' },
        ],
      },
      { version: '0.5.0', date: '2026-12-01', entries: [{ group: 'New', text: 'Dark mode.' }] },
    ]);
  });

  it('gives no releases for an empty or missing file', () => {
    expect(parseChangelog('')).toEqual([]);
    expect(parseChangelog('# Changelog\n\nNothing yet.\n')).toEqual([]);
  });

  it('reads a test beta section as a release too', () => {
    expect(parseChangelog('## 0.2.0-beta.1 - 2026-12-26\n\n### Fixes\n\n- A fix.\n')[0]?.version).toBe('0.2.0-beta.1');
  });
});
