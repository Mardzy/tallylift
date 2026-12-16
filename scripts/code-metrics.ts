// Size and style metrics for src/, shown on each CI run's summary page (cleanup epic #41). Information only: lint is
// what blocks. Run locally with `node scripts/code-metrics.ts`.
//
// Counts per file: lines, inline style props, hardcoded UI text (JSX text and text props) and components declared.
// New code (src/app, src/ui, src/shared, src/features) should show zero inline styles and zero hardcoded text.
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';

export type FileMetrics = { file: string; lines: number; styles: number; text: number; components: number };

const TEXT_PROPS =
  /\b(?:aria-label|label|title|placeholder|alt|hint|validationMessage)=(?:"[^"]*[A-Za-z][^"]*"|\{`[^`]*`\})/g;

export function measure(file: string, source: string): FileMetrics {
  const jsxText = [...source.matchAll(/>([^<>{}\n]*[A-Za-z]{2,}[^<>{}\n]*)</g)].filter(m => !/=>|&&/.test(m[1] ?? ''));
  return {
    file,
    lines: source.split('\n').length,
    styles: source.match(/\bstyle=\{/g)?.length ?? 0,
    text:
      jsxText.length + (source.match(TEXT_PROPS)?.length ?? 0) + (source.match(/showToast\(\s*["`']/g)?.length ?? 0),
    components: source.match(/^(?:export (?:default )?)?(?:function|const) [A-Z]\w*\s*[=(:]/gm)?.length ?? 0,
  };
}

function walk(dir: string): string[] {
  return readdirSync(dir).flatMap(name => {
    const path = join(dir, name);
    return statSync(path).isDirectory() ? walk(path) : [path];
  });
}

export function report(rows: FileMetrics[]): string {
  const sum = (key: keyof Omit<FileMetrics, 'file'>) => rows.reduce((n, r) => n + r[key], 0);
  const isNew = (f: string) => /^src\/(app|ui|shared|features)\//.test(f);
  const newRows = rows.filter(r => isNew(r.file));
  const worst = [...rows].sort((a, b) => b.styles + b.text - (a.styles + a.text)).slice(0, 10);
  return [
    '## Code metrics (src/)',
    '',
    '| | Files | Lines | Inline styles | Hardcoded text | Files over 150 lines |',
    '|---|---|---|---|---|---|',
    `| All | ${rows.length} | ${sum('lines')} | ${sum('styles')} | ${sum('text')} | ${rows.filter(r => r.lines > 150).length} |`,
    `| New code | ${newRows.length} | ${newRows.reduce((n, r) => n + r.lines, 0)} | ${newRows.reduce((n, r) => n + r.styles, 0)} | ${newRows.reduce((n, r) => n + r.text, 0)} | ${newRows.filter(r => r.lines > 150).length} |`,
    '',
    'Most inline styles and hardcoded text:',
    '',
    '| File | Lines | Inline styles | Hardcoded text | Components |',
    '|---|---|---|---|---|',
    ...worst.map(r => `| ${r.file} | ${r.lines} | ${r.styles} | ${r.text} | ${r.components} |`),
    '',
  ].join('\n');
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const rows = walk('src')
    .filter(f => /\.tsx?$/.test(f) && !/\.test\.tsx?$/.test(f))
    .map(f => measure(f.replaceAll('\\', '/'), readFileSync(f, 'utf8')));
  console.log(report(rows));
}
