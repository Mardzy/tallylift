import { describe, expect, it } from 'vitest';
import { compareVersions, parseVersion } from './compareVersions';

describe('parseVersion', () => {
  it('reads plain, v-prefixed and pre-release versions', () => {
    expect(parseVersion('0.1.0')).toEqual({ core: [0, 1, 0], pre: [] });
    expect(parseVersion('v1.20.3')).toEqual({ core: [1, 20, 3], pre: [] });
    expect(parseVersion('v1.0.0-rc.1')).toEqual({ core: [1, 0, 0], pre: ['rc', '1'] });
    expect(parseVersion('1.0.0+build5')).toEqual({ core: [1, 0, 0], pre: [] });
  });
  it('rejects text that is not a version', () => {
    expect(parseVersion('latest')).toBeNull();
    expect(parseVersion('1.2')).toBeNull();
    expect(parseVersion('')).toBeNull();
  });
});

describe('compareVersions', () => {
  it('compares numbers, not text', () => {
    expect(compareVersions('0.1.10', '0.1.9')).toBeGreaterThan(0);
    expect(compareVersions('0.2.0', '0.10.0')).toBeLessThan(0);
    expect(compareVersions('v1.0.0', '1.0.0')).toBe(0);
  });
  it('ranks a release above its pre-releases', () => {
    expect(compareVersions('1.0.0', '1.0.0-rc.1')).toBeGreaterThan(0);
    expect(compareVersions('1.0.0-rc.1', '1.0.0')).toBeLessThan(0);
  });
  it('orders pre-release identifiers', () => {
    expect(compareVersions('1.0.0-rc.2', '1.0.0-rc.10')).toBeLessThan(0);
    expect(compareVersions('1.0.0-alpha', '1.0.0-beta')).toBeLessThan(0);
    expect(compareVersions('1.0.0-rc', '1.0.0-rc.1')).toBeLessThan(0);
    expect(compareVersions('1.0.0-1', '1.0.0-alpha')).toBeLessThan(0);
  });
  it('is null when either side is not a version', () => {
    expect(compareVersions('nightly', '1.0.0')).toBeNull();
    expect(compareVersions('1.0.0', 'x')).toBeNull();
  });
});
