// The lint rule that keeps the path plugin's folder functions out (#830, #857).
// @vitest-environment node
import { ESLint } from 'eslint';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

const eslint = new ESLint({ cwd: resolve(import.meta.dirname, '../..') });

/** The restricted-import messages for `code`, linted as if it were the file at `filePath`. */
async function restricted(code: string, filePath: string): Promise<string[]> {
  const [result] = await eslint.lintText(code, { filePath });
  return (result?.messages ?? []).filter(m => m.ruleId === 'no-restricted-imports').map(m => m.message);
}

// One file per block of eslint.config.js that sets the rule, since a later block replaces an earlier one.
const FILES = [
  'src/data/tauri-fs.ts',
  'src/app/dataFolder.ts',
  'src/app/ToastContent.tsx',
  'src/shared/sync/useSyncStore.ts',
  'src/features/profile/useSettingsState.ts',
  'src/ui/useBackToClose.ts',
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
});
