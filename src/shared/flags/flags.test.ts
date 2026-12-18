import { describe, expect, it } from 'vitest';
import { FLAGS, staleFlags } from './flags';

describe('FLAGS', () => {
  it.each(Object.entries(FLAGS))('%s has an owner issue, a date and a description', (_name, flag) => {
    expect(flag.issue).toBeGreaterThan(0);
    expect(flag.added).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    expect(Number.isNaN(Date.parse(flag.added))).toBe(false);
    expect(flag.description.length).toBeGreaterThan(0);
  });
});

describe('staleFlags', () => {
  const flags = {
    fresh: { default: false, issue: 1, added: '2026-12-01', description: 'd' },
    old: { default: false, issue: 2, added: '2026-09-01', description: 'd' },
    older: { default: true, issue: 3, added: '2026-06-01', description: 'd' },
  };

  it('lists flags past the limit, oldest first', () => {
    expect(staleFlags(flags, new Date('2026-12-18'), 60).map(f => f.name)).toEqual(['older', 'old']);
  });

  it('counts whole days', () => {
    expect(staleFlags(flags, new Date('2026-12-18'), 0).find(f => f.name === 'fresh')?.days).toBe(17);
  });
});
