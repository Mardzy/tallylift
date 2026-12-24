// Builds latest.json for the desktop updater (Mac, Windows, Linux AppImage; docs/releasing.md, "Mac updates"), and refuses to
// when the setup is not safe. The Mac signature is required (the Mac build is the one that must always ship); a Windows or
// Linux platform whose signature file is missing is left out, and the others still publish.
// CLI: node scripts/updater-manifest.ts <version> <out.json> [mac=<sig-file>] [windows=<sig-file>] [linux=<sig-file>]
// (run from the repository root; mac is required)
import { existsSync, readFileSync, writeFileSync } from 'node:fs';

export const PUBKEY_PLACEHOLDER = 'REPLACE_WITH_UPDATER_PUBLIC_KEY';
const REPO_DOWNLOADS = 'https://github.com/Mardzy/tallylift/releases/download';
const SEMVER = /^\d+\.\d+\.\d+$/;

/** The asset the Mac job must attach to the release: Tauri's updater bundle, renamed with the version. */
export const tarballName = (version: string) => `TallyLift-${version}-universal.app.tar.gz`;
/** The Windows installer the updater runs (passive mode); its .sig is the signature. */
export const windowsAssetName = (version: string) => `TallyLift-${version}-x64-setup.exe`;
/** The Linux AppImage the updater swaps in place; its .sig is the signature. deb and rpm never self-update. */
export const linuxAssetName = (version: string) => `TallyLift-${version}-x86_64.AppImage`;

export type PlatformKey = 'mac' | 'windows' | 'linux';
export const PLATFORM_KEYS: PlatformKey[] = ['mac', 'windows', 'linux'];
/** Signature text per platform; `mac` is required, `windows` and `linux` may be left out (or empty) when their job produced no signed asset. */
export type Signatures = Partial<Record<PlatformKey, string>>;
const CONFIG_FILES: Record<PlatformKey, string> = {
  mac: 'src-tauri/tauri.macos.conf.json',
  windows: 'src-tauri/tauri.windows.conf.json',
  linux: 'src-tauri/tauri.linux.conf.json',
};

/** Problems with the updater config, empty when an update can be verified. Fails closed: no key, no updates. */
export function configProblems(config: unknown): string[] {
  const updater = (config as { plugins?: { updater?: { pubkey?: unknown; endpoints?: unknown } } })?.plugins?.updater;
  const problems: string[] = [];
  const pubkey = typeof updater?.pubkey === 'string' ? updater.pubkey.trim() : '';
  if (!pubkey || pubkey === PUBKEY_PLACEHOLDER) problems.push('plugins.updater.pubkey is not set (issue #516)');
  const endpoints = updater?.endpoints;
  if (
    !Array.isArray(endpoints) ||
    endpoints.length === 0 ||
    !endpoints.every(e => typeof e === 'string' && e.startsWith('https://'))
  )
    problems.push('plugins.updater.endpoints must be a list of https URLs');
  return problems;
}

/** latest.json: both Mac architectures point at the one universal bundle. Each `signatures` value is a .sig file's text. */
export function buildManifest(version: string, signatures: Signatures, pubDate: string) {
  if (!SEMVER.test(version)) throw new Error(`Not a version: ${version}`);
  const platforms: Record<string, { signature: string; url: string }> = {};
  const entry = (key: PlatformKey, asset: string) => ({
    signature: (signatures[key] ?? '').trim(),
    url: `${REPO_DOWNLOADS}/v${version}/${asset}`,
  });
  const mac = entry('mac', tarballName(version));
  if (!mac.signature) throw new Error('The Mac signature is missing: latest.json is not published without it');
  platforms['darwin-aarch64'] = mac;
  platforms['darwin-x86_64'] = mac;
  const windows = entry('windows', windowsAssetName(version));
  if (windows.signature) platforms['windows-x86_64'] = windows;
  const linux = entry('linux', linuxAssetName(version));
  if (linux.signature) platforms['linux-x86_64'] = linux;
  if (Object.keys(platforms).length === 0)
    throw new Error('No platform has a signature, so there is nothing to update to');
  return { version, notes: `TallyLift ${version}`, pub_date: pubDate, platforms };
}

/** The public keys across the desktop configs must be one key: a build signed with one key must verify in every app. */
export function keyProblems(configs: Partial<Record<PlatformKey, unknown>>): string[] {
  const keys = new Set(
    Object.values(configs).map(c =>
      String((c as { plugins?: { updater?: { pubkey?: unknown } } })?.plugins?.updater?.pubkey ?? '').trim(),
    ),
  );
  return keys.size > 1 ? ['the updater public keys in tauri.macos/windows/linux.conf.json differ'] : [];
}

if (process.argv[1]?.endsWith('updater-manifest.ts')) {
  const [version = '', out = '', ...pairs] = process.argv.slice(2);
  try {
    const configs = Object.fromEntries(
      PLATFORM_KEYS.map(k => [k, JSON.parse(readFileSync(CONFIG_FILES[k], 'utf8'))]),
    ) as Record<PlatformKey, unknown>;
    const problems = [...PLATFORM_KEYS.flatMap(k => configProblems(configs[k])), ...keyProblems(configs)];
    if (problems.length > 0) throw new Error(problems.join('; '));
    const signatures: Signatures = {};
    for (const pair of pairs) {
      const [key = '', file = ''] = pair.split('=');
      if (!(PLATFORM_KEYS as string[]).includes(key)) throw new Error(`Unknown platform: ${key}`);
      if (file && existsSync(file)) signatures[key as PlatformKey] = readFileSync(file, 'utf8');
      else
        console.log(`::notice title=No ${key} update::${key} has no signature file, so latest.json will not offer it.`);
    }
    const manifest = buildManifest(version, signatures, new Date().toISOString());
    writeFileSync(out, `${JSON.stringify(manifest, null, 2)}\n`);
    console.log(`Wrote ${out} for ${version}: ${Object.keys(manifest.platforms).join(', ')}`);
  } catch (error) {
    console.error(`::error title=Updater manifest::${error instanceof Error ? error.message : String(error)}`);
    process.exitCode = 1;
  }
}
