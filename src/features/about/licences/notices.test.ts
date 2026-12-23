import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { buildNotices, FILE, licenceText } from '../../../../scripts/gen-notices.ts';
import { notices } from './notices';

const pkg = JSON.parse(readFileSync(resolve(import.meta.dirname, '../../../../package.json'), 'utf8')) as {
  dependencies: Record<string, string>;
};

describe('generated notices', () => {
  const listed = new Set([...notices.notices.flatMap(n => n.packages), ...notices.withoutFile].map(p => p.name));

  it.each(Object.keys(pkg.dependencies))('cover the direct dependency %s (run node scripts/gen-notices.ts)', name => {
    expect(listed.has(name)).toBe(true);
  });

  it('has a non-empty text for every notice, and the OFL for the Barlow fonts', () => {
    expect(notices.notices.every(n => n.text.length > 0 && n.packages.length > 0)).toBe(true);
    const barlow = notices.notices.find(n => n.packages.some(p => p.name === '@fontsource/barlow'));
    expect(barlow?.licence).toBe('OFL-1.1');
  });
});

describe('buildNotices', () => {
  it('groups packages by licence text and lists packages with no licence file apart', () => {
    const dir = resolve(import.meta.dirname, '../../../..');
    const some = (name: string, licence: string, path: string) => ({
      name,
      versions: ['1.0.0'],
      paths: [path],
      license: licence,
      homepage: `https://example.com/${name}`,
    });
    const result = buildNotices({
      MIT: [some('a', 'MIT', dir), some('b', 'MIT', dir), some('nofile', 'MIT', resolve(dir, 'src'))],
    });
    expect(result.notices).toHaveLength(1);
    expect(result.notices[0]?.packages.map(p => p.name)).toEqual(['a', 'b']);
    expect(result.withoutFile.map(p => p.name)).toEqual(['nofile']);
  });

  it('lists a package installed in two versions once for each', () => {
    const dir = resolve(import.meta.dirname, '../../../..');
    const result = buildNotices({
      MIT: [{ name: 'twice', versions: ['1.0.0', '2.0.0'], paths: [dir, dir], license: 'MIT' }],
    });
    expect(result.notices[0]?.packages).toEqual([
      { name: 'twice', version: '1.0.0' },
      { name: 'twice', version: '2.0.0' },
    ]);
  });
});

describe('freshness', () => {
  it('lists exactly the installed production packages and versions (run node scripts/gen-notices.ts)', () => {
    const json = execFileSync('pnpm', ['licenses', 'list', '--prod', '--json'], {
      cwd: resolve(import.meta.dirname, '../../../..'),
      encoding: 'utf8',
      maxBuffer: 64 * 1024 * 1024,
    });
    const installed = Object.values(JSON.parse(json) as Record<string, { name: string; versions: string[] }[]>)
      .flat()
      .flatMap(p => p.versions.map(v => `${p.name}@${v}`))
      .sort();
    const listed = [...notices.notices.flatMap(n => n.packages), ...notices.withoutFile]
      .map(p => `${p.name}@${p.version}`)
      .sort();
    expect(listed).toEqual(installed);
  }, 60_000);
});

describe('licence file names', () => {
  it.each([
    'LICENSE',
    'LICENCE.md',
    'license.txt',
    'COPYING',
    'NOTICE',
    'LICENSE-MIT',
    'LICENSE-APACHE-2.0',
    'LICENSE_APACHE',
  ])('matches %s', name => expect(FILE.test(name)).toBe(true));

  it.each(['LICENSE.spdx', 'package.json', 'README.md'])('does not match %s', name =>
    expect(FILE.test(name)).toBe(false),
  );

  it('reads every licence file in a package directory, and ignores an SPDX tag', () => {
    const dir = mkdtempSync(join(tmpdir(), 'notices-'));
    writeFileSync(join(dir, 'LICENSE-MIT'), 'MIT License\n\nCopyright (c) Example\n');
    writeFileSync(join(dir, 'LICENSE-APACHE'), 'Apache License\n');
    writeFileSync(join(dir, 'LICENSE.spdx'), 'SPDXVersion: SPDX-2.3\n');
    expect(licenceText(dir)).toBe('Apache License\n\nMIT License\n\nCopyright (c) Example');
  });
});
