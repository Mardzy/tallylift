// The app version lives in three files, plus the matching Cargo.lock entry that `cargo --locked` insists on.
// `pnpm version:set <x.y.z>` rewrites them all; test/version.test.ts fails if they ever differ.
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const path = (file: string) => fileURLToPath(new URL(`../${file}`, import.meta.url));

// Each pattern captures: 1 the text before the version, 2 the version, 3 the quote after it.
const JSON_VERSION = /^(\s*"version":\s*")([^"]*)(")/m;
const CARGO_TOML_VERSION = /^(\[package\][^[]*?^version\s*=\s*")([^"]*)(")/m;
const CARGO_LOCK_VERSION = /^(name = "tallylift"\nversion = ")([^"]*)(")/m;

export const VERSION_FILES: Record<string, RegExp> = {
  'package.json': JSON_VERSION,
  'src-tauri/tauri.conf.json': JSON_VERSION,
  'src-tauri/Cargo.toml': CARGO_TOML_VERSION,
  'src-tauri/Cargo.lock': CARGO_LOCK_VERSION,
};

// No leading zeros, and minor and patch stay below 1000 so the numbers keep their order in Android's versionCode
// (scripts/release-version.ts), and the major stays 20 or below (Android's versionCode limit, 2,100,000,000). A testing build adds `-beta.N` (N from 1 to 98): `0.4.0-beta.2`. Nothing else is a suffix.
export const SEMVER = /^(0|[1-9]|1\d|20)\.(0|[1-9]\d{0,2})\.(0|[1-9]\d{0,2})(?:-beta\.([1-9]|[1-8]\d|9[0-8]))?$/;

export function versionIn(text: string, pattern: RegExp): string | undefined {
  return pattern.exec(text)?.[2];
}

export function withVersion(text: string, pattern: RegExp, version: string): string {
  return text.replace(pattern, `$1${version}$3`);
}

export function readVersions(): Record<string, string | undefined> {
  return Object.fromEntries(
    Object.entries(VERSION_FILES).map(([file, re]) => [file, versionIn(readFileSync(path(file), 'utf8'), re)]),
  );
}

export function setVersion(version: string): void {
  if (!SEMVER.test(version))
    throw new Error(
      `Version must look like 1.2.3 or 1.2.3-beta.1 (no leading zeros, major up to 20, minor and patch below 1000, beta 1 to 98), got "${version}"`,
    );
  const edits = Object.entries(VERSION_FILES).map(([file, re]) => {
    const text = readFileSync(path(file), 'utf8');
    if (versionIn(text, re) === undefined) throw new Error(`No version found in ${file}`);
    return [file, withVersion(text, re, version)] as const;
  });
  for (const [file, text] of edits) writeFileSync(path(file), text);
}
