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

// No leading zeros, and minor and patch stay below 1000 because Android's versionCode is major*1000000 + minor*1000 + patch.
export const SEMVER = /^(0|[1-9]\d*)\.(0|[1-9]\d{0,2})\.(0|[1-9]\d{0,2})$/;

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
    throw new Error(`Version must look like 1.2.3 (no leading zeros, minor and patch below 1000), got "${version}"`);
  const edits = Object.entries(VERSION_FILES).map(([file, re]) => {
    const text = readFileSync(path(file), 'utf8');
    if (versionIn(text, re) === undefined) throw new Error(`No version found in ${file}`);
    return [file, withVersion(text, re, version)] as const;
  });
  for (const [file, text] of edits) writeFileSync(path(file), text);
}
