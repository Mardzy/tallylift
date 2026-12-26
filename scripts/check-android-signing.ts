// pnpm android:build runs this first: a release build without signing fails in a second, not after the Rust build.
// Same rule as the guard in src-tauri/gen/android/app/build.gradle.kts (which stays as the last line of defence).
import { existsSync, readFileSync } from 'node:fs';
import { isAbsolute } from 'node:path';

const PROPERTIES_FILE = 'src-tauri/gen/android/keystore.properties';
const SETTINGS = [
  ['ANDROID_KEYSTORE_PATH', 'storeFile'],
  ['ANDROID_KEYSTORE_PASSWORD', 'storePassword'],
  ['ANDROID_KEY_ALIAS', 'keyAlias'],
  ['ANDROID_KEY_PASSWORD', 'keyPassword'],
] as const;

// Java properties escapes, as Gradle reads them: `C:\\keys\\r.jks` in the file is `C:\keys\r.jks`.
const ESCAPES: Record<string, string> = { t: '\t', n: '\n', r: '\r', f: '\f' };
const unescapeValue = (value: string): string => value.replace(/\\(.)/g, (_, char: string) => ESCAPES[char] ?? char);

export function parseProperties(text: string): Record<string, string> {
  const result: Record<string, string> = {};
  for (const line of text.split(/\r?\n/)) {
    const match = /^\s*([^#!=:\s][^=:]*?)\s*[=:]\s*(.*?)\s*$/.exec(line);
    const [, key, value] = match ?? [];
    if (key !== undefined && value !== undefined) result[key] = unescapeValue(value);
  }
  return result;
}

/** Problems with the signing setup, empty when a release build can be signed. */
export function signingProblems(env: Record<string, string | undefined>, properties: Record<string, string>): string[] {
  const problems: string[] = [];
  for (const [variable, key] of SETTINGS) {
    const value = env[variable]?.trim() || properties[key]?.trim();
    if (!value) problems.push(`${variable} (or ${key} in keystore.properties) is not set`);
    else if (key === 'storeFile' && !isAbsolute(value))
      problems.push(`${key} must be an absolute path, got "${value}"`);
  }
  return problems;
}

if (process.argv[1]?.endsWith('check-android-signing.ts')) {
  const properties = existsSync(PROPERTIES_FILE) ? parseProperties(readFileSync(PROPERTIES_FILE, 'utf8')) : {};
  const problems = signingProblems(process.env, properties);
  if (problems.length > 0) {
    console.error(
      `Release signing is not configured. Refusing to build an unsigned release.\n- ${problems.join('\n- ')}`,
    );
    console.error(
      'See docs/releasing.md#local-signed-android-build. For a debug build use `pnpm android:build:debug`.',
    );
    process.exitCode = 1;
  }
}
