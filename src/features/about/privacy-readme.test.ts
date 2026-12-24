// docs/privacy.md repeats the in-app text (strings.ts). This keeps them in step.
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { privacySections } from './privacySections';

const doc = readFileSync(resolve(import.meta.dirname, '..', '..', '..', 'docs', 'privacy.md'), 'utf8');

describe('privacy doc', () => {
  it('has a Privacy heading', () => {
    expect(doc).toContain('# Privacy\n');
  });

  it.each(privacySections.map(s => [s.heading, s] as const))('repeats "%s" word for word', (_, { heading, text }) => {
    expect(doc).toContain(`**${heading}.** ${text}`);
  });
});
