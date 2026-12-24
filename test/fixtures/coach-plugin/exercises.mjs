// @ts-nocheck
// A verbatim copy of normalizeName, parseExerciseTable and resolveExercise from the coach plugin (v1.0.0,
// scripts/lib/exercises.mjs, MIT, https://github.com/nikitavovch/claude-gym-coach), so a test can ask the plugin's own
// rules whether a name in exercises.md resolves. The plugin is not changed or depended on; refresh this copy by hand.
export function normalizeName(s) {
  return s
    .replace(/ё/gi, (c) => (c === 'Ё' ? 'Е' : 'е'))
    .toLowerCase()
    .replace(/[.,;:!]+$/, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function splitList(cell) {
  return cell
    .split(';')
    .map((s) => s.trim())
    .filter(Boolean);
}

export function parseExerciseTable(text) {
  const list = [];
  const index = new Map();

  for (const line of text.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed.startsWith('|')) continue;
    if (/^\|[\s:|-]+\|$/.test(trimmed)) continue;

    const cells = trimmed.slice(1, trimmed.endsWith('|') ? -1 : undefined).split('|').map((c) => c.trim());
    if (cells.length < 5) continue;
    if (/^exercise$/i.test(cells[0])) continue;

    const exercise = {
      canonical: cells[0],
      aliases: splitList(cells[1]),
      equipment: splitList(cells[2]),
      muscles: splitList(cells[3]),
      main: /^yes$/i.test(cells[4]),
    };

    list.push(exercise);
    index.set(normalizeName(exercise.canonical), exercise);
    for (const alias of exercise.aliases) {
      const key = normalizeName(alias);
      if (!index.has(key)) index.set(key, exercise);
    }
  }

  return { list, index };
}

export function resolveExercise(name, db) {
  return db.index.get(normalizeName(name)) ?? null;
}
