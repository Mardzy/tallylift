// The fs scope that reaches Android holds literal paths only. A variable such as $APPDATA makes the first fs command
// wait on Kotlin while Tauri holds its locks, and `exists`, `mkdir` and `remove` wait on the main thread's own path (#857).
// @vitest-environment node
import { readdirSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

interface Capability {
  platforms?: string[];
  permissions: (string | { identifier: string; allow?: { path?: string }[]; deny?: { path?: string }[] })[];
}

const DIR = resolve(import.meta.dirname, '../../src-tauri/capabilities');
const capabilities = readdirSync(DIR).map(file => JSON.parse(readFileSync(resolve(DIR, file), 'utf8')) as Capability);

function permissionsOn(platform: string): Capability['permissions'] {
  return capabilities.filter(c => c.platforms?.includes(platform) ?? true).flatMap(c => c.permissions);
}

function pathsOn(platform: string): string[] {
  return permissionsOn(platform)
    .flatMap(p => (typeof p === 'string' ? [] : [...(p.allow ?? []), ...(p.deny ?? [])]))
    .flatMap(entry => entry.path ?? []);
}

/** fs permissions that only allow a command. The plugin's sets (`fs:default`, `fs:allow-app-*`) bring $APP scopes. */
const COMMAND_ONLY = ['exists', 'mkdir', 'read-dir', 'read-text-file', 'remove', 'write-file', 'write-text-file'].map(
  command => `fs:allow-${command}`,
);

describe('the Android fs scope', () => {
  it('has no path variables', () => {
    expect(pathsOn('android').filter(path => path.includes('$'))).toEqual([]);
  });

  it('takes no fs permission that carries a scope of its own', () => {
    const fs = permissionsOn('android')
      .map(p => (typeof p === 'string' ? p : p.identifier))
      .filter(name => name.startsWith('fs:') && name !== 'fs:scope');
    expect(fs.filter(name => !COMMAND_ONLY.includes(name))).toEqual([]);
  });

  it("covers the app's data folder for every Android user", () => {
    expect(pathsOn('android')).toContain('/data/user/*/app.tallylift/**');
    expect(pathsOn('android')).toContain('/data/data/app.tallylift/**');
  });
});

describe('the desktop fs scope', () => {
  it.each(['linux', 'macOS', 'windows'])("covers the app's own folders on %s", platform => {
    const folders = ['$APPDATA', '$APPLOCALDATA', '$APPCONFIG'];
    expect(pathsOn(platform)).toEqual(folders.flatMap(folder => [folder, `${folder}/**`]));
  });
});
