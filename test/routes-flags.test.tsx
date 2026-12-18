// A route with a flag resolves only while the flag is on (#64).
import { describe, expect, it } from 'vitest';
import { resolve } from '../src/routes';

describe('flagged routes', () => {
  it('sends a flagged route home while its flag is off', () => {
    const r = resolve('more/flag-example', () => false);
    expect(r.entry.path).not.toBe('more/flag-example');
  });

  it('opens a flagged route once its flag is on', () => {
    const r = resolve('more/flag-example', () => true);
    expect(r.entry.path).toBe('more/flag-example');
    expect(r.redirected).toBe(false);
  });

  it('opens the feature flags screen by its link', () => {
    expect(resolve('profile/settings/developer').entry.path).toBe('profile/settings/developer');
  });
});
