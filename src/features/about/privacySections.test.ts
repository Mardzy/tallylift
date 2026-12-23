import { describe, expect, it } from 'vitest';
import { privacySections } from './privacySections';
import { privacy } from './strings';

describe('privacySections', () => {
  it('lists every privacy row once, with the data and the AI coach rows in it', () => {
    expect(privacySections).toHaveLength(Object.keys(privacy.sections).length);
    expect(privacySections.map(s => s.heading)).toEqual([
      'Your data stays in files',
      'GitHub sync',
      'AI coach',
      'App updates',
      'Your token and key',
      'No analytics, no account',
    ]);
  });
});
