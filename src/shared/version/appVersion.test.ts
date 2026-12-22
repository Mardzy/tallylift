import { describe, expect, it } from 'vitest';
import pkg from '../../../package.json';
import { APP_VERSION } from './appVersion';

describe('APP_VERSION', () => {
  it('is the version in package.json', () => {
    expect(APP_VERSION).toBe(pkg.version);
  });

  it('looks like a semantic version', () => {
    expect(APP_VERSION).toMatch(/^\d+\.\d+\.\d+/);
  });
});
