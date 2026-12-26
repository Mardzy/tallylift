import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { apkProblem, releaseApks } from '../scripts/find-apk.ts';

let root: string;
const touch = (path: string) => {
  mkdirSync(join(root, path, '..'), { recursive: true });
  writeFileSync(join(root, path), 'x');
};

beforeEach(() => {
  root = mkdtempSync(join(tmpdir(), 'find-apk-'));
});
afterEach(() => rmSync(root, { recursive: true, force: true }));

describe('releaseApks', () => {
  it('finds the APK whatever its flavour folder and name', () => {
    touch('universal/release/app-universal-release.apk');
    expect(releaseApks(root)).toEqual([join(root, 'universal/release/app-universal-release.apk')]);
    touch('arm64/release/app-arm64-release.apk');
    expect(releaseApks(root)).toHaveLength(2);
  });
  it('ignores unsigned, debug and non-APK files', () => {
    touch('universal/release/app-universal-release-unsigned.apk');
    touch('universal/debug/app-universal-debug.apk');
    touch('universal/release/output-metadata.json');
    expect(releaseApks(root)).toEqual([]);
  });
  it('returns nothing for a missing folder', () => expect(releaseApks(join(root, 'nope'))).toEqual([]));
});

describe('apkProblem', () => {
  it('accepts exactly one', () => expect(apkProblem(['a-release.apk'], 'out')).toBeUndefined());
  it('rejects none', () =>
    expect(apkProblem([], 'out')).toBe('Expected exactly one *-release.apk under out, found 0.'));
  it('rejects two and lists them', () =>
    expect(apkProblem(['a-release.apk', 'b-release.apk'], 'out')).toBe(
      'Expected exactly one *-release.apk under out, found 2: a-release.apk, b-release.apk.',
    ));
});
