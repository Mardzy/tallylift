// Builds latest.json for the Mac updater (docs/releasing.md, "Mac updates"), and refuses to when the setup is not safe.
// CLI: node scripts/updater-manifest.ts <version> <signature-file> <out.json>   (run from the repository root)
import { readFileSync, writeFileSync } from 'node:fs';

export const PUBKEY_PLACEHOLDER = 'REPLACE_WITH_UPDATER_PUBLIC_KEY';
const REPO_DOWNLOADS = 'https://github.com/Mardzy/tallylift/releases/download';
const SEMVER = /^\d+\.\d+\.\d+$/;

/** The asset the Mac job must attach to the release: Tauri's updater bundle, renamed with the version. */
export const tarballName = (version: string) => `TallyLift-${version}-universal.app.tar.gz`;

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

/** latest.json: both Mac architectures point at the one universal bundle. `signature` is the .sig file's text. */
export function buildManifest(version: string, signature: string, pubDate: string) {
  if (!SEMVER.test(version)) throw new Error(`Not a version: ${version}`);
  const sig = signature.trim();
  if (!sig) throw new Error('The signature file is empty');
  const platform = { signature: sig, url: `${REPO_DOWNLOADS}/v${version}/${tarballName(version)}` };
  return {
    version,
    notes: `TallyLift ${version}`,
    pub_date: pubDate,
    platforms: { 'darwin-aarch64': platform, 'darwin-x86_64': platform },
  };
}

if (process.argv[1]?.endsWith('updater-manifest.ts')) {
  const [version = '', sigFile = '', out = ''] = process.argv.slice(2);
  try {
    const problems = configProblems(JSON.parse(readFileSync('src-tauri/tauri.macos.conf.json', 'utf8')));
    if (problems.length > 0) throw new Error(problems.join('; '));
    const manifest = buildManifest(version, readFileSync(sigFile, 'utf8'), new Date().toISOString());
    writeFileSync(out, `${JSON.stringify(manifest, null, 2)}\n`);
    console.log(`Wrote ${out} for ${version}`);
  } catch (error) {
    console.error(`::error title=Updater manifest::${error instanceof Error ? error.message : String(error)}`);
    process.exitCode = 1;
  }
}
