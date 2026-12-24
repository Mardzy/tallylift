import { describe, expect, it } from 'vitest';
import { SEMVER, VERSION_FILES, readVersions, versionIn, withVersion } from '../scripts/version-files.ts';

describe('app version', () => {
  it('is the same in every file that carries it', () => {
    const versions = readVersions();
    expect(Object.keys(versions).sort()).toEqual(Object.keys(VERSION_FILES).sort());
    for (const version of Object.values(versions)) expect(version).toMatch(SEMVER);
    expect(new Set(Object.values(versions)).size, JSON.stringify(versions)).toBe(1);
  });

  it('accepts only versions that give Android a rising versionCode', () => {
    for (const ok of ['0.1.0', '1.20.300', '0.999.999', '0.4.0-beta.1', '0.4.0-beta.98', '20.999.999'])
      expect(ok).toMatch(SEMVER);
    for (const bad of [
      '01.2.3',
      '1.02.3',
      '1.2.03',
      '0.1000.0',
      '0.1.1000',
      '1.2',
      '1.2.3-alpha',
      '1.2.3-beta',
      '1.2.3-beta.0',
      '1.2.3-beta.99',
      '21.0.0',
    ])
      expect(bad).not.toMatch(SEMVER);
  });

  it('is rewritten in place and nothing else changes', () => {
    const toml = '[package]\nname = "tallylift"\nversion = "0.1.0"\n\n[dependencies]\nserde = { version = "1" }\n';
    const re = VERSION_FILES['src-tauri/Cargo.toml']!;
    expect(withVersion(toml, re, '0.1.1')).toBe(toml.replace('0.1.0', '0.1.1'));
    const lock = 'name = "other"\nversion = "9.9.9"\n\nname = "tallylift"\nversion = "0.1.0"\n';
    expect(versionIn(lock, VERSION_FILES['src-tauri/Cargo.lock']!)).toBe('0.1.0');
    const json = '{\n  "name": "x",\n  "version": "0.1.0"\n}\n';
    expect(withVersion(json, VERSION_FILES['package.json']!, '0.2.0')).toBe(json.replace('0.1.0', '0.2.0'));
  });
});
