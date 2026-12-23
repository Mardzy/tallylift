import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { buildManifest, configProblems, PUBKEY_PLACEHOLDER, tarballName } from '../scripts/updater-manifest.ts';

const good = { plugins: { updater: { pubkey: 'dW50cnVzdGVk', endpoints: ['https://github.com/x/latest.json'] } } };

describe('updater manifest', () => {
  it('points both Mac architectures at the versioned universal bundle', () => {
    const m = buildManifest('0.2.0', 'SIG\n', '2026-12-24T00:00:00.000Z');
    expect(m.version).toBe('0.2.0');
    expect(m.platforms['darwin-aarch64']).toEqual({
      signature: 'SIG',
      url: `https://github.com/Mardzy/tallylift/releases/download/v0.2.0/${tarballName('0.2.0')}`,
    });
    expect(m.platforms['darwin-x86_64']).toEqual(m.platforms['darwin-aarch64']);
  });

  it('refuses a bad version or an empty signature', () => {
    expect(() => buildManifest('v0.2.0', 'SIG', '')).toThrow();
    expect(() => buildManifest('0.2', 'SIG', '')).toThrow();
    expect(() => buildManifest('0.2.0', '  \n', '')).toThrow();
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

  it('keeps the shipped config on the rolling updater release, still waiting for the key', () => {
    const config = JSON.parse(readFileSync('src-tauri/tauri.macos.conf.json', 'utf8'));
    expect(config.plugins.updater.endpoints).toEqual([
      'https://github.com/Mardzy/tallylift/releases/download/updater/latest.json',
    ]);
    expect(config.bundle.createUpdaterArtifacts).toBe(true);
  });
});
