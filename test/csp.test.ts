// The Tauri content security policy: scripts only from the app itself, connections only to what the app calls.
// Why each source is allowed: src-tauri/README.md#content-security-policy.
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

const root = resolve(import.meta.dirname, '..');
const security = JSON.parse(readFileSync(resolve(root, 'src-tauri/tauri.conf.json'), 'utf8')).app.security;

const directives = (policy: string) =>
  Object.fromEntries(
    policy
      .split(';')
      .map(d => d.trim().split(/\s+/))
      .filter(d => d[0])
      .map(([name, ...sources]) => [name, sources]),
  ) as Record<string, string[]>;

const prod = directives(security.csp);

describe('Tauri content security policy', () => {
  it('runs scripts only from the app, with no inline or eval', () => {
    expect(prod['script-src']).toEqual(["'self'"]);
  });

  it('connects only to the app, Tauri IPC, GitHub and Anthropic', () => {
    expect(prod['connect-src']).toEqual([
      "'self'",
      'ipc:',
      'http://ipc.localhost',
      'https://api.github.com',
      'https://api.anthropic.com',
    ]);
  });

  it('blocks plugins, frames, base and form posts', () => {
    for (const name of ['object-src', 'frame-src', 'base-uri', 'form-action']) expect(prod[name]).toEqual(["'none'"]);
  });

  it('keeps inline styles (Fluent injects them at runtime) and leaves style-src to the policy', () => {
    expect(prod['style-src']).toContain("'unsafe-inline'");
    expect(security.dangerousDisableAssetCspModification).toContain('style-src');
  });

  it('lets the dev policy reach only the Vite server beyond the production one', () => {
    const dev = directives(security.devCsp);
    const extra = (dev['connect-src'] ?? []).filter(s => !(prod['connect-src'] ?? []).includes(s));
    expect(dev['connect-src']).toEqual(expect.arrayContaining(prod['connect-src'] ?? []));
    expect(extra).toEqual(['ws://localhost:5173', 'http://localhost:5173', 'ws://*:5174', 'http://*:5173']);
  });

  it('has no inline script in index.html', () => {
    const html = readFileSync(resolve(root, 'index.html'), 'utf8');
    const inline = [...html.matchAll(/<script(?![^>]*\bsrc=)[^>]*>/g)];
    expect(inline).toEqual([]);
  });
});
