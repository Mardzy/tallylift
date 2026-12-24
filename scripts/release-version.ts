// The release channel and Android versionCode of an app version (docs/releasing.md, "Channels").
//   node scripts/release-version.ts 0.4.0        -> stable
//   node scripts/release-version.ts 0.4.0-beta.2 -> testing build, marked pre-release on GitHub
// With no argument it reads the version from src-tauri/tauri.conf.json. It prints key=value lines for $GITHUB_OUTPUT.
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { SEMVER } from './version-files.ts';

/** Android refuses a versionCode above this. */
export const MAX_VERSION_CODE = 2_100_000_000;
/** A stable release outranks every beta of the same x.y.z, so it takes the top slot of its hundred. */
const STABLE_SLOT = 99;

export interface ReleaseVersion {
  version: string;
  channel: 'stable' | 'beta';
  prerelease: boolean;
  versionCode: number;
}

/**
 * (major*1,000,000 + minor*1,000 + patch) * 100 + slot, where slot is the beta number (1 to 98) or 99 for stable.
 * So 0.4.0-beta.1 < 0.4.0-beta.2 < 0.4.0 < 0.4.1-beta.1, and an installed app only ever updates upwards.
 */
export function releaseVersion(version: string): ReleaseVersion {
  const m = SEMVER.exec(version);
  if (!m) throw new Error(`Not a release version: "${version}" (expected 1.2.3 or 1.2.3-beta.1)`);
  const [major, minor, patch] = [Number(m[1]), Number(m[2]), Number(m[3])];
  const beta = m[4] === undefined ? undefined : Number(m[4]);
  const versionCode = (major * 1_000_000 + minor * 1_000 + patch) * 100 + (beta ?? STABLE_SLOT);
  if (beta !== undefined && beta > 98) throw new Error(`Beta number must be 1 to 98, got ${beta}`);
  if (versionCode > MAX_VERSION_CODE)
    throw new Error(`Version ${version} gives versionCode ${versionCode}, above Android's limit`);
  return { version, channel: beta === undefined ? 'stable' : 'beta', prerelease: beta !== undefined, versionCode };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  try {
    const arg =
      process.argv[2] ??
      (
        JSON.parse(readFileSync(fileURLToPath(new URL('../src-tauri/tauri.conf.json', import.meta.url)), 'utf8')) as {
          version: string;
        }
      ).version;
    const r = releaseVersion(arg);
    console.log(`version=${r.version}\nchannel=${r.channel}\nprerelease=${r.prerelease}\nversioncode=${r.versionCode}`);
  } catch (error) {
    console.error(error instanceof Error ? error.message : error);
    process.exitCode = 1;
  }
}
