// node scripts/gen-notices.ts: write src/features/about/licences/notices.json from the installed production
// dependencies (`pnpm licenses`). Run it after `pnpm install` whenever dependencies change; a unit test checks that
// every direct dependency is in the file. Licence texts are copied from each package, never written by hand.
import { execFileSync } from 'node:child_process';
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { format, resolveConfig } from 'prettier';
import type { MissingNotice, Notice, NoticePackage, Notices } from '../src/features/about/licences/types.ts';

interface ListedPackage {
  name: string;
  versions: string[];
  paths: string[];
  license: string;
  homepage?: string;
}

const FILE = /^(licen[sc]e|copying|notice)(\.(md|txt))?$/i;

/** Drop the indent a file's lines share (after its title line), so a text indented under its title reads flush left. */
export function dedent(text: string): string {
  const lines = text.split('\n');
  const indents = lines
    .slice(1)
    .filter(line => line.trim() !== '')
    .map(line => line.length - line.trimStart().length);
  const common = indents.length === 0 ? 0 : Math.min(...indents);
  return lines
    .map((line, i) => (i === 0 ? line : line.slice(Math.min(common, line.length - line.trimStart().length)).trimEnd()))
    .join('\n');
}

/** Join a paragraph's hard-wrapped lines into one, so the text wraps to the screen. Indented lines (lists) stay apart. */
export function reflow(text: string): string {
  return text
    .split('\n\n')
    .map(paragraph => {
      const lines = paragraph.split('\n');
      return lines.some(line => line.startsWith(' ')) ? paragraph : lines.join(' ');
    })
    .join('\n\n');
}

function licenceText(dir: string): string {
  const files = readdirSync(dir)
    .filter(name => FILE.test(name))
    .sort();
  return files
    .map(name => reflow(dedent(readFileSync(join(dir, name), 'utf8').replaceAll('\r\n', '\n').trim())))
    .join('\n\n')
    .trim();
}

/** Group the listed packages by licence text, biggest group first, so one text is stored once. */
export function buildNotices(listed: Record<string, ListedPackage[]>): Notices {
  const byText = new Map<string, Notice>();
  const withoutFile: MissingNotice[] = [];
  for (const [licence, packages] of Object.entries(listed)) {
    for (const pkg of packages) {
      const version = pkg.versions[0] ?? '';
      const text = pkg.paths[0] ? licenceText(pkg.paths[0]) : '';
      if (text === '') {
        withoutFile.push({ name: pkg.name, version, licence, homepage: pkg.homepage ?? '' });
        continue;
      }
      const group = byText.get(text) ?? { licence, text, packages: [] };
      if (!group.licence.split(', ').includes(licence)) group.licence += `, ${licence}`;
      group.packages.push({ name: pkg.name, version });
      byText.set(text, group);
    }
  }
  const byName = (a: NoticePackage, b: NoticePackage) => a.name.localeCompare(b.name);
  const notices = [...byText.values()].map(n => ({ ...n, packages: n.packages.sort(byName) }));
  notices.sort((a, b) => b.packages.length - a.packages.length || a.text.localeCompare(b.text));
  return { notices, withoutFile: withoutFile.sort(byName) };
}

async function main() {
  const root = resolve(import.meta.dirname, '..');
  const out = join(root, 'src/features/about/licences/notices.json');
  const json = execFileSync('pnpm', ['licenses', 'list', '--prod', '--json', '--long'], {
    cwd: root,
    encoding: 'utf8',
    maxBuffer: 64 * 1024 * 1024,
  });
  const notices = buildNotices(JSON.parse(json) as Record<string, ListedPackage[]>);
  const config = (await resolveConfig(out)) ?? {};
  writeFileSync(out, await format(JSON.stringify(notices), { ...config, filepath: out }));
  const count = notices.notices.reduce((sum, n) => sum + n.packages.length, 0);
  console.log(`${count} packages in ${notices.notices.length} notices, ${notices.withoutFile.length} without a file`);
}

if (process.argv[1] === import.meta.filename) await main();
