import { describe, expect, it } from 'vitest';
import { releaseVersion } from '../scripts/release-version.ts';
import { SEMVER } from '../scripts/version-files.ts';

describe('releaseVersion', () => {
  it('marks a plain version stable and a -beta.N version a pre-release', () => {
    expect(releaseVersion('0.4.0')).toMatchObject({ channel: 'stable', prerelease: false });
    expect(releaseVersion('0.4.0-beta.2')).toMatchObject({ channel: 'beta', prerelease: true });
  });

  it('gives the versionCode numbers that rise: betas, then the stable, then the next betas', () => {
    const order = [
      '0.4.0-beta.1',
      '0.4.0-beta.2',
      '0.4.0-beta.98',
      '0.4.0',
      '0.4.1-beta.1',
      '0.4.1',
      '0.5.0-beta.1',
      '1.0.0',
    ];
    const codes = order.map(v => releaseVersion(v).versionCode);
    expect(codes).toEqual([...codes].sort((a, b) => a - b));
    expect(new Set(codes).size).toBe(codes.length);
  });

  it('computes the formula', () => {
    expect(releaseVersion('0.1.0').versionCode).toBe(100_099);
    expect(releaseVersion('0.4.0-beta.2').versionCode).toBe(400_002);
    expect(releaseVersion('1.0.0').versionCode).toBe(100_000_099);
  });

  it('stays under Android limit and rejects what it cannot place', () => {
    expect(releaseVersion('20.999.999').versionCode).toBeLessThanOrEqual(2_100_000_000);
    expect(() => releaseVersion('21.0.0')).toThrow();
    for (const bad of [
      '21.0.0',
      '1.2',
      '1.2.3-alpha',
      '1.2.3-beta',
      '1.2.3-beta.0',
      '1.2.3-beta.99',
      '1.2.3-beta.01',
      'v1.2.3',
    ])
      expect(() => releaseVersion(bad)).toThrow();
  });

  it('is the same pattern the version files use', () => {
    expect('0.4.0-beta.2').toMatch(SEMVER);
    expect('0.4.0-rc.1').not.toMatch(SEMVER);
  });
});
