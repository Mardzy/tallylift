import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { buildNotices, dedent, reflow } from '../../../../scripts/gen-notices.ts';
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
});

describe('dedent', () => {
  it('removes the indent the lines after the title share, and keeps deeper indents', () => {
    expect(dedent('MIT License\n\n    Copyright (c) A\n\n    Permission\n      nested  ')).toBe(
      'MIT License\n\nCopyright (c) A\n\nPermission\n  nested',
    );
  });

  it('leaves a one-line text alone', () => {
    expect(dedent('Unlicense')).toBe('Unlicense');
  });
});

describe('reflow', () => {
  it('joins hard-wrapped lines within a paragraph and keeps paragraphs and indented lists', () => {
    expect(reflow('one\ntwo\n\nthree\n\n(a) x\n  (b) y')).toBe('one two\n\nthree\n\n(a) x\n  (b) y');
  });
});
