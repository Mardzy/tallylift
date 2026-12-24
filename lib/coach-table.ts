// Keeps the coach plugin's exercises.md able to name an exercise the app logs under a catalog name: the plugin flags
// a name its table does not know ("unknown exercise"). The first time a set is logged under such a name, the table
// gets an alias on the row that already stands for it, or else a row of its own, never a second row for one movement.
import { upsertExerciseRow } from './exercise-edit';
import { LEGACY_NAMES } from './exercise-legacy';
import type { ExerciseDisplay } from './types';

/** The plugin's `normalizeName`: what two names must share to be the same key in its table. */
const key = (s: string) =>
  s
    .replace(/ё/gi, c => (c === 'Ё' ? 'Е' : 'е'))
    .toLowerCase()
    .replace(/[.,;:!]+$/, '')
    .replace(/\s+/g, ' ')
    .trim();

const cells = (line: string) =>
  line
    .trim()
    .slice(1, line.trim().endsWith('|') ? -1 : undefined)
    .split('|')
    .map(c => c.trim());
const isRow = (line: string) => line.trim().startsWith('|') && !/^\|[\s:|-]+\|$/.test(line.trim());

/** Catalog vocabulary back into the coach table's own words. */
const COACH_EQUIPMENT: Record<string, string> = { 'body only': 'bodyweight', kettlebells: 'kettlebell' };
const COACH_MUSCLE: Record<string, string> = {
  quadriceps: 'quads',
  abdominals: 'abs',
  'middle back': 'back-upper',
  'lower back': 'lower-back',
  lats: 'back-lats',
  traps: 'back-upper',
};

/**
 * `markdown` with a way for the plugin to resolve `id`: unchanged when it already does; an alias on the row that
 * stands for an old name of `id` (see exercise-legacy); otherwise a new row from the catalog entry.
 */
export function withCoachName(markdown: string, id: string, entry: ExerciseDisplay): string {
  const eol = markdown.includes('\r\n') ? '\r\n' : '\n';
  const lines = markdown.split(/\r?\n/);
  const rows = lines.map((l, i) => ({ i, c: isRow(l) ? cells(l) : null })).filter(r => r.c && r.c.length >= 5);
  const index = new Map<string, number>(); // normalised name or alias -> line, first row wins like the plugin's
  for (const { i, c } of rows) {
    if (!c || /^exercise$/i.test(c[0] ?? '')) continue;
    index.set(key(c[0] ?? ''), i);
    for (const a of (c[1] ?? '').split(';')) if (a.trim() && !index.has(key(a))) index.set(key(a), i);
  }
  if (index.has(key(id))) return markdown;
  for (const [old, target] of Object.entries(LEGACY_NAMES)) {
    const at = target === id ? index.get(key(old)) : undefined;
    if (at === undefined) continue;
    const c = cells(lines[at] ?? '');
    c[1] = [...(c[1] ?? '').split(';').map(s => s.trim()), id].filter(Boolean).join('; ');
    lines[at] = `| ${c.join(' | ')} |`;
    return lines.join(eol);
  }
  const row: ExerciseDisplay = {
    ...entry,
    ...(entry.equipment ? { equipment: COACH_EQUIPMENT[entry.equipment] ?? entry.equipment } : {}),
    primaryMuscles: (entry.primaryMuscles ?? []).map(m => COACH_MUSCLE[m] ?? m),
  };
  const next = upsertExerciseRow(markdown, id, { ...row, aliases: [] });
  return eol === '\r\n' ? next.replace(/\n/g, '\r\n') : next;
}
