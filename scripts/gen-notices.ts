// node scripts/gen-notices.ts: write scripts/notices/notices.json from the installed production
// dependencies (`pnpm licenses`). Run it after `pnpm install` whenever dependencies change; a unit test checks that
// every direct dependency is in the file. Licence texts are copied byte for byte (trimmed) from each package's licence file, never written by hand.
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { format, resolveConfig } from 'prettier';
import type { MissingNotice, Notice, NoticePackage, Notices } from './notices/types.ts';
import { VERSION_FILES } from './version-files.ts';

const CARGO_LOCK_APP_VERSION = VERSION_FILES['src-tauri/Cargo.lock']!;

interface ListedPackage {
  name: string;
  versions: string[];
  paths: string[];
  license: string;
  homepage?: string;
}

// LICENSE, LICENCE.md, COPYING, NOTICE.txt, LICENSE-MIT, LICENSE-APACHE-2.0 ... but not LICENSE.spdx, which is only a tag.
export const FILE = /^(?!.*\.spdx$)(licen[sc]e|copying|copyright|notice)([-_.].*)?$/i;

/**
 * Packages that ship no licence file. Their text is copied byte for byte from the upstream repository (file and
 * source recorded here) and stored in scripts/licence-texts/. Add an entry only after checking the repository.
 */
export const FALLBACK_TEXTS: Record<string, { files: string[]; source: string }> = {
  '@fluentui/react-icons': from(
    'https://github.com/microsoft/fluentui-system-icons/blob/main/LICENSE',
    'fluentui-system-icons.LICENSE',
  ),
  ...group(
    [
      '@tauri-apps/plugin-dialog',
      '@tauri-apps/plugin-fs',
      '@tauri-apps/plugin-opener',
      '@tauri-apps/plugin-process',
      '@tauri-apps/plugin-updater',
    ],
    from(
      'https://github.com/tauri-apps/plugins-workspace (LICENSE_MIT, LICENSE_APACHE-2.0)',
      'plugins-workspace.LICENSE_MIT',
      'plugins-workspace.LICENSE_APACHE-2.0',
    ),
  ),
  ...group(
    ['embla-carousel', 'embla-carousel-autoplay', 'embla-carousel-fade'],
    from('https://github.com/davidjerleke/embla-carousel/blob/master/LICENSE', 'embla-carousel.LICENSE'),
  ),
  standardwebhooks: from(
    'https://github.com/standard-webhooks/standard-webhooks/blob/main/libraries/javascript/LICENSE',
    'standard-webhooks-javascript.LICENSE',
  ),
  // Rust crates (from their repositories at the commit named in the crate's .cargo_vcs_info.json, or the default branch).
  'alloc-stdlib': from(
    'https://github.com/dropbox/rust-alloc-no-stdlib/blob/master/LICENSE',
    'alloc-no-stdlib.LICENSE',
  ),
  ...group(
    ['jni', 'jni-macros'],
    from(
      'https://github.com/jni-rs/jni-rs (LICENSE-MIT, LICENSE-APACHE)',
      'jni-rs.LICENSE-MIT',
      'jni-rs.LICENSE-APACHE',
    ),
  ),
  'jni-sys-macros': from(
    'https://github.com/jni-rs/jni-sys (LICENSE-MIT, LICENSE-APACHE)',
    'jni-sys.LICENSE-MIT',
    'jni-sys.LICENSE-APACHE',
  ),
  ...group(
    ['ndk', 'ndk-sys'],
    from('https://github.com/rust-mobile/ndk (LICENSE-MIT, LICENSE-APACHE)', 'ndk.LICENSE-MIT', 'ndk.LICENSE-APACHE'),
  ),
  'ndk-context': from(
    'https://github.com/rust-windowing/android-ndk-rs (LICENSE-MIT, LICENSE-APACHE)',
    'android-ndk-rs.LICENSE-MIT',
    'android-ndk-rs.LICENSE-APACHE',
  ),
  'rustls-platform-verifier-android': from(
    'https://github.com/rustls/rustls-platform-verifier (LICENSE-MIT, LICENSE-APACHE)',
    'rustls-platform-verifier.LICENSE-MIT',
    'rustls-platform-verifier.LICENSE-APACHE',
  ),
  // The objc2 crates: these four are MIT only, all the others MIT, Zlib or Apache-2.0.
  ...group(
    ['objc2', 'block2', 'objc2-foundation', 'objc2-encode'],
    from('https://github.com/madsmtm/objc2/blob/main/LICENSE-MIT.txt', 'objc2.LICENSE-MIT.txt'),
  ),
  ...group(
    [
      'dispatch2',
      'objc2-app-kit',
      'objc2-core-foundation',
      'objc2-core-graphics',
      'objc2-exception-helper',
      'objc2-io-surface',
      'objc2-osa-kit',
      'objc2-quartz-core',
      'objc2-uniform-type-identifiers',
      'objc2-web-kit',
    ],
    from(
      'https://github.com/madsmtm/objc2 (LICENSE-MIT.txt, LICENSE-ZLIB.txt, LICENSE-APACHE.txt)',
      'objc2.LICENSE-MIT.txt',
      'objc2.LICENSE-ZLIB.txt',
      'objc2.LICENSE-APACHE.txt',
    ),
  ),
  // No licence file upstream: the standard Apache-2.0 text from the SPDX list, with the holder named in the repository's file-header template.
  'iota-crypto': from(
    'https://github.com/iotaledger/crypto.rs/blob/main/.license_template (holder) and the SPDX Apache-2.0 text',
    'iota-crypto.COPYRIGHT',
    'spdx.Apache-2.0.txt',
  ),
  // No licence file upstream or in the crate: the standard MPL-2.0 text from the SPDX list. Source: https://github.com/servo/stylo
  selectors: from('https://github.com/spdx/license-list-data/blob/main/text/MPL-2.0.txt', 'spdx.MPL-2.0.txt'),
};

function from(source: string, ...files: string[]) {
  return { files, source };
}

function group(names: string[], entry: { files: string[]; source: string }) {
  return Object.fromEntries(names.map(name => [name, entry]));
}

function fallbackText(name: string): string {
  const dir = resolve(import.meta.dirname, 'licence-texts');
  const entry = FALLBACK_TEXTS[name];
  if (!entry) return '';
  return entry.files
    .map(file => readFileSync(join(dir, file), 'utf8').replaceAll('\r\n', '\n').trim())
    .join('\n\n')
    .trim();
}

export function licenceText(dir: string): string {
  const files = readdirSync(dir)
    .filter(name => FILE.test(name))
    .sort();
  return files
    .map(name => readFileSync(join(dir, name), 'utf8').replaceAll('\r\n', '\n').trim())
    .join('\n\n')
    .trim();
}

/** Group the listed packages by licence text, biggest group first, so one text is stored once. */
export function buildNotices(listed: Record<string, ListedPackage[]>): Notices {
  const byText = new Map<string, Notice>();
  const withoutFile: MissingNotice[] = [];
  for (const [declared, packages] of Object.entries(listed)) {
    const licence = normaliseLicence(declared);
    for (const pkg of packages) {
      // One entry per installed version, so a package present twice is listed twice.
      pkg.paths.forEach((path, i) => {
        const version = pkg.versions[i] ?? pkg.versions[0] ?? '';
        const text = licenceText(path) || fallbackText(pkg.name);
        if (text === '') {
          withoutFile.push({ name: pkg.name, version, licence, homepage: pkg.homepage ?? '' });
          return;
        }
        const grp = byText.get(text) ?? { licence, text, packages: [] };
        if (!grp.licence.split(', ').includes(licence)) grp.licence += `, ${licence}`;
        grp.packages.push({ name: pkg.name, version });
        byText.set(text, grp);
      });
    }
  }
  const byName = (a: NoticePackage, b: NoticePackage) => a.name.localeCompare(b.name);
  const notices = [...byText.values()].map(n => ({ ...n, packages: n.packages.sort(byName) }));
  notices.sort((a, b) => b.packages.length - a.packages.length || a.text.localeCompare(b.text));
  return { notices, withoutFile: withoutFile.sort(byName) };
}

/** Platforms the app ships on: the Android APK and the macOS builds. Linux and Windows builds are not distributed. */
export const CRATE_TARGETS = ['aarch64-linux-android', 'aarch64-apple-darwin', 'x86_64-apple-darwin'];

interface MetaPackage {
  id: string;
  name: string;
  version: string;
  license: string | null;
  repository: string | null;
  homepage: string | null;
  manifest_path: string;
  /** null for the app's own crates (path dependencies), which are not third-party. */
  source?: string | null;
}
interface Meta {
  packages: MetaPackage[];
  resolve: { root: string; nodes: { id: string; deps: { pkg: string; dep_kinds: { kind: string | null }[] }[] }[] };
}

/** The crates linked into the app: reachable from the app crate through normal (not build or dev) dependencies. */
export function linkedCrates(metas: Meta[]): MetaPackage[] {
  const found = new Map<string, MetaPackage>();
  for (const meta of metas) {
    const packages = new Map(meta.packages.map(p => [p.id, p]));
    const nodes = new Map(meta.resolve.nodes.map(n => [n.id, n]));
    const seen = new Set<string>();
    const todo = [meta.resolve.root];
    for (let id = todo.pop(); id !== undefined; id = todo.pop()) {
      if (seen.has(id)) continue;
      seen.add(id);
      for (const dep of nodes.get(id)?.deps ?? []) {
        if (dep.dep_kinds.some(k => k.kind === null)) todo.push(dep.pkg);
      }
    }
    seen.delete(meta.resolve.root);
    for (const id of seen) {
      const p = packages.get(id);
      if (p && p.source !== null) found.set(`${p.name}@${p.version}`, p);
    }
  }
  return [...found.values()];
}

function crateListing(root: string): Record<string, ListedPackage[]> {
  const metas = CRATE_TARGETS.map(
    target =>
      JSON.parse(
        execFileSync(
          'sh',
          [
            join(root, 'scripts/with-cargo.sh'),
            'cargo',
            'metadata',
            '--format-version',
            '1',
            '--locked',
            '--filter-platform',
            target,
          ],
          { cwd: join(root, 'src-tauri'), encoding: 'utf8', maxBuffer: 256 * 1024 * 1024 },
        ),
      ) as Meta,
  );
  const listed: Record<string, ListedPackage[]> = {};
  for (const p of linkedCrates(metas)) {
    const licence = normaliseLicence(p.license);
    (listed[licence] ??= []).push({
      name: p.name,
      versions: [p.version],
      paths: [dirname(p.manifest_path)],
      license: licence,
      homepage: p.repository ?? p.homepage ?? '',
    });
  }
  return listed;
}

/** One spelling per licence expression: "MIT/Apache-2.0" and "Apache-2.0 OR MIT" both become "Apache-2.0 OR MIT". */
export function normaliseLicence(licence: string | null): string {
  if (!licence) return 'unknown';
  if (/\bAND\b|\bWITH\b|\(/.test(licence)) return licence;
  return licence
    .split(/\s*(?:\sOR\s|\/)\s*/)
    .sort()
    .join(' OR ');
}

/**
 * Fingerprint of the Rust lockfile the notices were generated from; a unit test compares it. The app's own entry
 * (`tallylift`) is hashed without its version: it is not third-party software, and every release changes it, which
 * would otherwise fail the release PR until the notices were regenerated by hand.
 */
export function lockfileHash(root: string): string {
  const lock = readFileSync(join(root, 'src-tauri/Cargo.lock'), 'utf8');
  return createHash('sha256').update(lock.replace(CARGO_LOCK_APP_VERSION, '$1-$3')).digest('hex');
}

function mergeListings(...listings: Record<string, ListedPackage[]>[]): Record<string, ListedPackage[]> {
  const merged: Record<string, ListedPackage[]> = {};
  for (const listing of listings) {
    for (const [licence, packages] of Object.entries(listing)) (merged[licence] ??= []).push(...packages);
  }
  return merged;
}

/** A tilde fence longer than any run of tildes in the text, so the text can never close it early. */
export function fenceFor(text: string): string {
  const longest = Math.max(0, ...[...text.matchAll(/~+/g)].map(m => m[0].length));
  return '~'.repeat(Math.max(4, longest + 1));
}

/** The same notices as one Markdown file for the repository and the release: licence texts verbatim, in fences. */
export function renderNoticesMarkdown(notices: Notices): string {
  const groups = notices.notices.map(n => {
    const fence = fenceFor(n.text);
    const names = n.packages.map(p => `- ${p.name} ${p.version}`).join('\n');
    return `## ${n.licence}\n\n${names}\n\n${fence}text\n${n.text}\n${fence}`;
  });
  const missing = notices.withoutFile.map(p => `- ${p.name} ${p.version}, ${p.licence}: ${p.homepage}`).join('\n');
  const tail = missing === '' ? [] : [`## Licence file not shipped in the package\n\n${missing}`];
  const intro =
    '# Third-party notices\n\nTallyLift is open source under the MIT licence (see LICENSE). It includes the packages and Rust crates below, each under its own licence. This file is generated by `node scripts/gen-notices.ts`; do not edit it by hand.';
  return `${[intro, ...groups, ...tail].join('\n\n')}\n`;
}

async function main() {
  const root = resolve(import.meta.dirname, '..');
  const out = join(root, 'scripts/notices/notices.json');
  const json = execFileSync('pnpm', ['licenses', 'list', '--prod', '--json', '--long'], {
    cwd: root,
    encoding: 'utf8',
    maxBuffer: 64 * 1024 * 1024,
  });
  const web = JSON.parse(json) as Record<string, ListedPackage[]>;
  const notices = { ...buildNotices(mergeListings(web, crateListing(root))), cargoLockSha256: lockfileHash(root) };
  const config = (await resolveConfig(out)) ?? {};
  writeFileSync(out, await format(JSON.stringify(notices), { ...config, filepath: out }));
  writeFileSync(join(root, 'THIRD-PARTY-NOTICES.md'), renderNoticesMarkdown(notices));
  const count = notices.notices.reduce((sum, n) => sum + n.packages.length, 0);
  console.log(`${count} packages in ${notices.notices.length} notices, ${notices.withoutFile.length} without a file`);
}

if (process.argv[1] === import.meta.filename) await main();
