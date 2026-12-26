// The release workflow runs this after the Android build: it finds the one signed release APK Gradle wrote and copies it to the
// published name (TallyLift-<version>.apk, the asset the in-app updater downloads). Gradle's flavour folder and file name are not
// ours to hard-code (#832), so it searches for `*-release.apk` and fails unless there is exactly one.
import { copyFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

/** Every `*-release.apk` under `root`, sorted. A missing folder has none. */
export function releaseApks(root: string): string[] {
  let entries;
  try {
    entries = readdirSync(root, { recursive: true, withFileTypes: true });
  } catch {
    return [];
  }
  return entries
    .filter(entry => entry.isFile() && entry.name.endsWith('-release.apk'))
    .map(entry => join(entry.parentPath, entry.name))
    .sort();
}

/** An error message, or undefined when exactly one release APK was built. */
export function apkProblem(found: string[], root: string): string | undefined {
  if (found.length === 1) return undefined;
  return `Expected exactly one *-release.apk under ${root}, found ${found.length}${found.length ? `: ${found.join(', ')}` : ''}.`;
}

if (process.argv[1]?.endsWith('find-apk.ts')) {
  const [root, destination] = process.argv.slice(2);
  const found = root ? releaseApks(root) : [];
  const problem =
    root && destination ? apkProblem(found, root) : 'usage: find-apk.ts <apk output folder> <destination file>';
  if (problem || !destination || found[0] === undefined) {
    console.error(`::error title=APK not found::${problem ?? 'No APK.'}`);
    process.exitCode = 1;
  } else {
    copyFileSync(found[0], destination);
    console.log(`${found[0]} -> ${destination}`);
  }
}
