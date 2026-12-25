import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import {
  buildManifest,
  configProblems,
  keyProblems,
  linuxAssetName,
  PUBKEY_PLACEHOLDER,
  tarballName,
  windowsAssetName,
} from '../scripts/updater-manifest.ts';

const good = { plugins: { updater: { pubkey: 'dW50cnVzdGVk', endpoints: ['https://github.com/x/latest.json'] } } };

describe('updater manifest', () => {
  it('points both Mac architectures at the versioned universal bundle', () => {
    const m = buildManifest('0.2.0', { mac: 'SIG\n' }, '2026-12-24T00:00:00.000Z');
    expect(m.version).toBe('0.2.0');
    expect(m.platforms['darwin-aarch64']).toEqual({
      signature: 'SIG',
      url: `https://github.com/Mardzy/tallylift/releases/download/v0.2.0/${tarballName('0.2.0')}`,
    });
    expect(m.platforms['darwin-x86_64']).toEqual(m.platforms['darwin-aarch64']);
  });

  it('adds Windows and Linux entries that point at the setup exe and the AppImage', () => {
    const m = buildManifest('0.2.0', { mac: 'M', windows: 'W\n', linux: 'L' }, '');
    const base = 'https://github.com/Mardzy/tallylift/releases/download/v0.2.0';
    expect(m.platforms['windows-x86_64']).toEqual({ signature: 'W', url: `${base}/${windowsAssetName('0.2.0')}` });
    expect(m.platforms['linux-x86_64']).toEqual({ signature: 'L', url: `${base}/${linuxAssetName('0.2.0')}` });
    expect(windowsAssetName('0.2.0')).toBe('TallyLift-0.2.0-x64-setup.exe');
    expect(linuxAssetName('0.2.0')).toBe('TallyLift-0.2.0-x86_64.AppImage');
  });

  it('leaves out a Windows or Linux platform with no signature and keeps the others', () => {
    expect(Object.keys(buildManifest('0.2.0', { mac: 'M', linux: ' ' }, '').platforms)).toEqual([
      'darwin-aarch64',
      'darwin-x86_64',
    ]);
    expect(Object.keys(buildManifest('0.2.0', { mac: 'M', windows: 'W' }, '').platforms)).toEqual([
      'darwin-aarch64',
      'darwin-x86_64',
      'windows-x86_64',
    ]);
  });

  it('refuses a bad version or a missing Mac signature', () => {
    expect(() => buildManifest('v0.2.0', { mac: 'SIG' }, '')).toThrow();
    expect(() => buildManifest('0.2', { mac: 'SIG' }, '')).toThrow();
    expect(() => buildManifest('0.2.0', { mac: '  \n' }, '')).toThrow();
    expect(() => buildManifest('0.2.0', {}, '')).toThrow();
    expect(() => buildManifest('0.2.0', { windows: 'W', linux: 'L' }, '')).toThrow(/Mac signature/);
  });

  it('wants the same public key in every desktop config', () => {
    const other = { plugins: { updater: { ...good.plugins.updater, pubkey: 'other' } } };
    expect(keyProblems({ mac: good, windows: good, linux: good })).toEqual([]);
    expect(keyProblems({ mac: good, windows: other, linux: good })).toHaveLength(1);
  });

  it('fails closed without a public key or an https endpoint', () => {
    expect(configProblems(good)).toEqual([]);
    expect(configProblems({})).toHaveLength(2);
    expect(
      configProblems({ plugins: { updater: { ...good.plugins.updater, pubkey: PUBKEY_PLACEHOLDER } } }),
    ).toHaveLength(1);
    expect(configProblems({ plugins: { updater: { ...good.plugins.updater, endpoints: ['http://x'] } } })).toHaveLength(
      1,
    );
  });

  it.each(['macos', 'windows', 'linux'])(
    'keeps the %s config on the rolling updater release, signing its artifacts',
    os => {
      const config = JSON.parse(readFileSync(`src-tauri/tauri.${os}.conf.json`, 'utf8'));
      expect(config.plugins.updater.endpoints).toEqual([
        'https://github.com/Mardzy/tallylift/releases/download/updater/latest.json',
      ]);
      expect(config.bundle.createUpdaterArtifacts).toBe(true);
      expect(configProblems(config)).toEqual([]);
    },
  );

  it('installs on Windows in passive mode', () => {
    const config = JSON.parse(readFileSync('src-tauri/tauri.windows.conf.json', 'utf8'));
    expect(config.plugins.updater.windows.installMode).toBe('passive');
  });
});
