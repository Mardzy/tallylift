// The README's Privacy section repeats the in-app text (strings.ts). This keeps them in step.
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { privacySections } from './privacySections';

const readme = readFileSync(resolve(import.meta.dirname, '..', '..', '..', 'README.md'), 'utf8');

describe('README privacy', () => {
  it('has a Privacy section', () => {
    expect(readme).toContain('\n## Privacy\n');
  });

  it.each(privacySections.map(s => [s.heading, s] as const))('repeats "%s" word for word', (_, { heading, text }) => {
    expect(readme).toContain(`**${heading}.** ${text}`);
  });
});
