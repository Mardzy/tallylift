// The lint rule that keeps the path plugin's folder functions out (#830, #857).
// @vitest-environment node
import { ESLint } from 'eslint';
import { readdirSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

const ROOT = resolve(import.meta.dirname, '../..');
const eslint = new ESLint({ cwd: ROOT });

/** The restricted-import messages for `code`, linted as if it were the file at `filePath`. */
async function restricted(code: string, filePath: string): Promise<string[]> {
  const [result] = await eslint.lintText(code, { filePath });
  // A parse error would report nothing and pass the "allowed" cases, so fail loudly.
  expect(result?.messages.filter(m => m.fatal)).toEqual([]);
  return (result?.messages ?? []).filter(m => m.ruleId === 'no-restricted-imports').map(m => m.message);
}

// One file per block of eslint.config.js that sets the rule, since a later block replaces an earlier one.
const FILES = [
  'src/data/tauri-fs.ts',
  'src/app/dataFolder.ts',
  'src/app/ToastContent.tsx',
  'src/shared/sync/useSyncStore.ts',
  'src/features/profile/useSettingsState.ts',
  'src/ui/useBackToClose/useBackToClose.ts',
];

describe('path plugin imports', () => {
  it.each(FILES)(
    'in %s: folder functions fail, join and dirname pass',
    async file => {
      const bad = "import { appDataDir } from '@tauri-apps/api/path';\nexport { appDataDir };\n";
      const good = "import { dirname, join } from '@tauri-apps/api/path';\nexport { dirname, join };\n";
      expect(await restricted(bad, file)).toHaveLength(1);
      expect(await restricted(good, file)).toEqual([]);
    },
    30_000,
  );

  it('every folder function the path plugin exports fails, and so does the root `path` namespace', async () => {
    const types = readFileSync(resolve(ROOT, 'node_modules/@tauri-apps/api/path.d.ts'), 'utf8');
    const names = [...types.matchAll(/function (\w+Dir|resolveResource)\(/g)].map(m => m[1]);
    const code = `import { ${names.join(', ')} } from '@tauri-apps/api/path';\nexport { ${names.join(', ')} };\n`;
    expect(names.length).toBeGreaterThan(20);
    expect(await restricted(code, 'src/data/tauri-fs.ts')).toHaveLength(names.length);
    const root = "import { path } from '@tauri-apps/api';\nexport { path };\n";
    expect(await restricted(root, 'src/data/tauri-fs.ts')).toHaveLength(1);
  }, 30_000);

  // no-restricted-imports does not see `await import(...)`.
  it('no source file imports the path plugin dynamically', () => {
    const dynamic = readdirSync(resolve(ROOT, 'src'), { recursive: true, encoding: 'utf8' })
      .filter(file => /\.tsx?$/.test(file) && !/\.test\./.test(file))
      .filter(file =>
        /import\(\s*['"]@tauri-apps\/api(\/path)?['"]/.test(readFileSync(resolve(ROOT, 'src', file), 'utf8')),
      );
    expect(dynamic).toEqual([]);
  });
});
