import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import {
  buildNotices,
  FALLBACK_TEXTS,
  fenceFor,
  FILE,
  licenceText,
  linkedCrates,
  normaliseLicence,
  renderNoticesMarkdown,
  lockfileHash,
} from '../scripts/gen-notices.ts';
import data from '../scripts/notices/notices.json';
import type { Notices } from '../scripts/notices/types.ts';

const notices: Notices = data;

const pkg = JSON.parse(readFileSync(resolve(import.meta.dirname, '../package.json'), 'utf8')) as {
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
    const dir = resolve(import.meta.dirname, '..');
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
    const dir = resolve(import.meta.dirname, '..');
    const result = buildNotices({
      MIT: [{ name: 'twice', versions: ['1.0.0', '2.0.0'], paths: [dir, dir], license: 'MIT' }],
    });
    expect(result.notices[0]?.packages).toEqual([
      { name: 'twice', version: '1.0.0' },
      { name: 'twice', version: '2.0.0' },
    ]);
  });
});

const root = resolve(import.meta.dirname, '..');
const everyPackage = [...notices.notices.flatMap(n => n.packages), ...notices.withoutFile].map(
  p => `${p.name}@${p.version}`,
);

describe('freshness', () => {
  it('lists every installed web package, and only crates that Cargo.lock still has (run node scripts/gen-notices.ts)', () => {
    const json = execFileSync('pnpm', ['licenses', 'list', '--prod', '--json'], {
      cwd: root,
      encoding: 'utf8',
      maxBuffer: 64 * 1024 * 1024,
    });
    const installed = Object.values(JSON.parse(json) as Record<string, { name: string; versions: string[] }[]>)
      .flat()
      .flatMap(p => p.versions.map(v => `${p.name}@${v}`));
    expect(installed.filter(id => !everyPackage.includes(id))).toEqual([]);
    const lock = readFileSync(resolve(root, 'src-tauri/Cargo.lock'), 'utf8');
    const locked = new Set(
      [...lock.matchAll(/\[\[package\]\]\nname = "([^"]+)"\nversion = "([^"]+)"/g)].map(m => `${m[1]}@${m[2]}`),
    );
    expect(everyPackage.filter(id => !installed.includes(id) && !locked.has(id))).toEqual([]);
  }, 60_000);

  it('was generated from the current src-tauri/Cargo.lock (run node scripts/gen-notices.ts)', () => {
    expect(
      notices.cargoLockSha256,
      'src-tauri/Cargo.lock changed: run `node scripts/gen-notices.ts` (needs cargo) and commit notices.json',
    ).toBe(lockfileHash(root));
  });

  it("ignores the app's own version in Cargo.lock, so a release does not need regenerated notices", () => {
    const dir = mkdtempSync(join(tmpdir(), 'notices-'));
    mkdirSync(join(dir, 'src-tauri'));
    const lock = readFileSync(resolve(root, 'src-tauri/Cargo.lock'), 'utf8');
    writeFileSync(
      join(dir, 'src-tauri/Cargo.lock'),
      lock.replace(/^(name = "tallylift"\nversion = ")[^"]*/m, '$19.9.9-beta.9'),
    );
    expect(lockfileHash(dir)).toBe(lockfileHash(root));
    writeFileSync(
      join(dir, 'src-tauri/Cargo.lock'),
      lock.replace('name = "serde"\nversion = "', 'name = "serde"\nversion = "0.'),
    );
    expect(lockfileHash(dir)).not.toBe(lockfileHash(root));
  });

  it('lists the crates the app links, with the licence texts of its direct dependencies', () => {
    for (const name of ['tauri', 'serde', 'serde_json', 'tauri-plugin-dialog', 'tauri-plugin-keyring-store']) {
      expect(everyPackage.some(id => id.startsWith(`${name}@`))).toBe(true);
    }
  });
});

describe('fallback licence texts', () => {
  it.each(Object.entries(FALLBACK_TEXTS))('%s has its text files and a source', (_name, entry) => {
    expect(entry.source).toMatch(/^https:\/\/github\.com\//);
    for (const file of entry.files) {
      expect(existsSync(resolve(root, 'scripts/licence-texts', file))).toBe(true);
    }
  });

  it('leaves no listed package without a licence text', () => {
    expect(notices.withoutFile).toEqual([]);
  });
});

describe('normaliseLicence', () => {
  it.each([
    ['MIT/Apache-2.0', 'Apache-2.0 OR MIT'],
    ['Apache-2.0 / MIT', 'Apache-2.0 OR MIT'],
    ['MIT OR Apache-2.0', 'Apache-2.0 OR MIT'],
    ['Unlicense/MIT', 'MIT OR Unlicense'],
    ['MIT', 'MIT'],
    ['(MIT OR Apache-2.0) AND Unicode-3.0', '(MIT OR Apache-2.0) AND Unicode-3.0'],
    [null, 'unknown'],
  ])('%s becomes %s', (input, expected) => expect(normaliseLicence(input)).toBe(expected));
});

describe('linkedCrates', () => {
  const crate = (name: string) => ({
    id: name,
    name,
    version: '1.0.0',
    license: 'MIT',
    repository: null,
    homepage: null,
    manifest_path: `/x/${name}/Cargo.toml`,
    source: name === 'own' ? null : 'registry+https://github.com/rust-lang/crates.io-index',
  });
  const dep = (id: string, kind: string | null) => ({ pkg: id, dep_kinds: [{ kind }] });

  it('keeps normal dependencies of the app, drops build and dev ones, the app itself and its own path crates', () => {
    const crates = linkedCrates([
      {
        packages: ['app', 'lib', 'child', 'own', 'buildonly', 'devonly'].map(crate),
        resolve: {
          root: 'app',
          nodes: [
            { id: 'app', deps: [dep('lib', null), dep('buildonly', 'build'), dep('devonly', 'dev')] },
            { id: 'lib', deps: [dep('child', null), dep('own', null)] },
            { id: 'own', deps: [] },
            { id: 'child', deps: [] },
            { id: 'buildonly', deps: [dep('devonly', null)] },
            { id: 'devonly', deps: [] },
          ],
        },
      },
    ]);
    expect(crates.map(c => c.name).sort()).toEqual(['child', 'lib']);
  });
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

describe('THIRD-PARTY-NOTICES.md', () => {
  it('is the generated file, up to date with notices.json (run node scripts/gen-notices.ts)', () => {
    expect(readFileSync(resolve(root, 'THIRD-PARTY-NOTICES.md'), 'utf8')).toBe(renderNoticesMarkdown(notices));
  });

  it('keeps every licence text verbatim and lists every package', () => {
    const md = renderNoticesMarkdown(notices);
    expect(notices.notices.every(n => md.includes(n.text))).toBe(true);
    expect(everyPackage.every(id => md.includes(id.replace(/@(?=[^@]*$)/, ' ')))).toBe(true);
  });

  it('lists a package with no licence file with its home page', () => {
    const md = renderNoticesMarkdown({
      notices: [],
      withoutFile: [{ name: 'gamma', version: '3.0.0', licence: 'MIT', homepage: 'https://example.com/gamma' }],
    });
    expect(md).toContain('- gamma 3.0.0, MIT: https://example.com/gamma');
  });
});

describe('fenceFor', () => {
  it('is four tildes, or one more than the longest run in the text', () => {
    expect(fenceFor('plain')).toBe('~~~~');
    expect(fenceFor('a ~~~ b')).toBe('~~~~');
    expect(fenceFor('a ~~~~ b ~~~~~~ c')).toBe('~~~~~~~');
  });

  it('keeps a text that contains a tilde fence inside its own, longer one', () => {
    const text = 'before\n~~~~\nafter';
    const md = renderNoticesMarkdown({
      notices: [{ licence: 'MIT', text, packages: [{ name: 'a', version: '1' }] }],
      withoutFile: [],
    });
    expect(md).toContain(`~~~~~text\n${text}\n~~~~~\n`);
  });
});
