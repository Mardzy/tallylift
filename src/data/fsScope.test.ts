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
const androidPaths = readdirSync(DIR)
  .map(file => JSON.parse(readFileSync(resolve(DIR, file), 'utf8')) as Capability)
  .filter(capability => capability.platforms?.includes('android') ?? true)
  .flatMap(capability => capability.permissions)
  .flatMap(p => (typeof p === 'string' ? [] : [...(p.allow ?? []), ...(p.deny ?? [])]))
  .flatMap(entry => entry.path ?? []);

describe('the Android fs scope', () => {
  it('has no path variables', () => {
    expect(androidPaths.filter(path => path.includes('$'))).toEqual([]);
  });

  it("covers the app's data folder for every Android user", () => {
    expect(androidPaths).toContain('/data/user/*/app.tallylift/**');
    expect(androidPaths).toContain('/data/data/app.tallylift/**');
  });
});
