// docs/disclaimer.md repeats the in-app text (src/shared/disclaimer/strings.ts). This keeps them in step.
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { disclaimerSections } from '../src/shared/disclaimer/sections';

const doc = readFileSync(resolve(import.meta.dirname, '..', 'docs', 'disclaimer.md'), 'utf8');

describe('disclaimer doc', () => {
  it('has a Disclaimer heading', () => {
    expect(doc).toContain('# Disclaimer\n');
  });

  it.each(disclaimerSections.map(s => [s.heading, s] as const))(
    'repeats "%s" word for word',
    (_, { heading, text }) => {
      expect(doc).toContain(`**${heading}.** ${text}`);
    },
  );
});
