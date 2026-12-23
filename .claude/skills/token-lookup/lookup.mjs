#!/usr/bin/env node
// Finds the Fluent design token for a raw CSS value: node .claude/skills/token-lookup/lookup.mjs 12px "#616161" 600
// Exact matches first, then the nearest px values. Values come from webLightTheme (dark mode uses the same names).
import { webLightTheme } from '@fluentui/react-components';

const entries = Object.entries(webLightTheme).map(([name, value]) => [name, String(value)]);
const px = v => (/^-?\d+(\.\d+)?px$/.test(v) ? parseFloat(v) : null);
const family = name => name.replace(/(Base\d+|Hero\d+|X*[SML]Nudge|X*[SML]|None|Thin|Thick|Thicker|Thickest|\d+)$/, '');

for (const query of process.argv.slice(2)) {
  const q = query.trim().toLowerCase();
  const exact = entries.filter(([, v]) => v.toLowerCase() === q);
  console.log(`\n${query}`);
  if (exact.length) {
    exact.forEach(([name, value]) => console.log(`  tokens.${name}  (${value})`));
    continue;
  }
  const n = px(q) ?? (/^\d+(\.\d+)?$/.test(q) ? parseFloat(q) : null);
  if (n === null) {
    console.log(
      '  no token has this value: use the nearest semantic colour token, or a named constant in src/ui/tokens.ts',
    );
    continue;
  }
  const near = entries
    .filter(([, v]) => px(v) !== null)
    .map(([name, v]) => ({ name, v, d: Math.abs((px(v) ?? 0) - n), fam: family(name) }))
    .sort((a, b) => a.d - b.d);
  const seen = new Set();
  for (const t of near) {
    if (seen.has(t.fam) || t.d > 4) {
      continue;
    }
    seen.add(t.fam);
    console.log(`  nearest ${t.fam}: tokens.${t.name}  (${t.v})`);
  }
  if (!seen.size) {
    console.log('  no token within 4px: add a named constant to src/ui/tokens.ts');
  }
}
