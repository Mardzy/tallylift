// The README's Disclaimer section repeats the in-app text (src/shared/disclaimer/strings.ts). This keeps them in step.
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { disclaimerSections } from '../src/shared/disclaimer/sections';

const readme = readFileSync(resolve(import.meta.dirname, '..', 'README.md'), 'utf8');
const section = readme.slice(readme.indexOf('## Disclaimer'));

describe('README disclaimer', () => {
  it('has a Disclaimer section', () => {
    expect(readme).toContain('\n## Disclaimer\n');
  });

  it.each(disclaimerSections.map(s => [s.heading, s] as const))(
    'repeats "%s" word for word',
    (_, { heading, text }) => {
      expect(section).toContain(`**${heading}.** ${text}`);
    },
  );
});
