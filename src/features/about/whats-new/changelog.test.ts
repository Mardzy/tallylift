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

  it('reads Windows line endings', () => {
    expect(parseChangelog('## 0.2.0 - 2026-12-26\r\n\r\n### New\r\n\r\n- One.\r\n')).toHaveLength(1);
  });

  it('ignores a heading that is not a release, with everything under it', () => {
    const text = '## 0.2.0 - 2026-12-26\n\n### New\n\n- One.\n\n## Unreleased\n\n### New\n\n- Draft.\n';
    expect(parseChangelog(text)).toEqual([
      { version: '0.2.0', date: '2026-12-26', entries: [{ group: 'New', text: 'One.' }] },
    ]);
  });

  it('leaves out a release with no entries and bullets that sit under no group', () => {
    expect(parseChangelog('## 0.2.0 - 2026-12-26\n\n- Loose.\n\n## 0.1.0 - 2026-12-01\n\n### New\n\n- A.\n')).toEqual([
      { version: '0.1.0', date: '2026-12-01', entries: [{ group: 'New', text: 'A.' }] },
    ]);
  });

  it('keeps two identical entries', () => {
    const text = '## 0.2.0 - 2026-12-26\n\n### Fixes\n\n- Same.\n- Same.\n';
    expect(parseChangelog(text)[0]?.entries).toHaveLength(2);
  });
});
