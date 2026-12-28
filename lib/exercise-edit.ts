// Create, edit, archive and delete exercises: validation and the coach `exercises.md` table rows.
// App-only fields (kit, side, cues, links, archived, ...) live in `exercises.app.json` next to it.
import { isHiddenOld } from './exercise-legacy.ts';
import type { ExerciseDisplay, ExerciseNames } from './types.ts';

export const EQUIPMENT = [
  'cable',
  'machine',
  'barbell',
  'dumbbell',
  'body only',
  'kettlebells',
  'bands',
  'e-z curl bar',
  'other',
] as const;
export const MUSCLES = [
  'abdominals',
  'abductors',
  'adductors',
  'biceps',
  'calves',
  'chest',
  'forearms',
  'glutes',
  'hamstrings',
  'lats',
  'lower back',
  'middle back',
  'neck',
  'quadriceps',
  'shoulders',
  'traps',
  'triceps',
] as const;
export const LEVELS = ['beginner', 'intermediate', 'expert'] as const;
export const MECHANICS = ['compound', 'isolation'] as const;

export interface ExerciseForm {
  name: string;
  kit: string;
  side: '' | 'L/R';
  equipment: string;
  muscle: string;
  level: string;
  mechanic: string;
  /** Comma or semicolon separated. */
  aliases: string;
  description: string;
  /** One per line. */
  cues: string;
  /** One per line: "Title | https://..." or just the URL. */
  links: string;
}

export const emptyForm = (): ExerciseForm => ({
  name: '',
  kit: '',
  side: '',
  equipment: 'cable',
  muscle: 'chest',
  level: 'beginner',
  mechanic: 'isolation',
  aliases: '',
  description: '',
  cues: '',
  links: '',
});

export function formFrom(e: ExerciseDisplay): ExerciseForm {
  return {
    name: e.name,
    kit: e.kit,
    side: e.side,
    equipment: e.equipment ?? 'other',
    muscle: e.primaryMuscles?.[0] ?? 'chest',
    level: e.level ?? 'beginner',
    mechanic: e.mechanic ?? 'isolation',
    aliases: (e.aliases ?? []).join(', '),
    description: e.description ?? '',
    cues: (e.cues ?? []).join('\n'),
    links: (e.links ?? []).map(l => `${l.title} | ${l.url}`).join('\n'),
  };
}

const lines = (s: string) =>
  s
    .split('\n')
    .map(l => l.trim())
    .filter(Boolean);

export function parseLinks(text: string): { links: { title: string; url: string }[]; errors: string[] } {
  const links: { title: string; url: string }[] = [];
  const errors: string[] = [];
  for (const l of lines(text)) {
    const [a, b] = l.includes('|') ? [l.slice(0, l.indexOf('|')).trim(), l.slice(l.indexOf('|') + 1).trim()] : ['', l];
    if (!/^https:\/\/[^\s]+$/i.test(b)) errors.push(`"${l}" is not a link: use https://... or "Title | https://..."`);
    else links.push({ title: a || b, url: b });
  }
  return { links, errors };
}

/** What two names share when they read as the same one: case and extra spaces don't count. */
export const nameKey = (name: string) => name.trim().replace(/\s+/g, ' ').toLowerCase();

/**
 * Every spelling an exercise other than `editing` answers to (log name, display name, alias, and the names in
 * exercises.md, `table`), as `nameKey` → that exercise. A new or renamed exercise may not use one: its sets would be
 * filed under the other. The edited exercise's own log name and display name are never taken, so data that already
 * holds a clash can still be saved. A hidden old entry's aliases file nothing, so they don't count.
 */
export function takenNames(
  names: ExerciseNames,
  editing: string | null,
  table: ReadonlyMap<string, string> = new Map(),
): Map<string, string> {
  const taken = new Map<string, string>();
  const own = editing === null ? [] : [editing, names[editing]?.name ?? editing].map(nameKey);
  const add = (spelling: string, id: string) => {
    const key = nameKey(spelling);
    if (!own.includes(key) && !taken.has(key)) taken.set(key, id);
  };
  for (const [id, e] of Object.entries(names)) {
    if (id === editing) continue;
    for (const spelling of [id, e.name, ...(isHiddenOld(id, e, names) ? [] : (e.aliases ?? []))]) add(spelling, id);
  }
  for (const [spelling, id] of table) if (!editing || nameKey(id) !== nameKey(editing)) add(spelling, id);
  return taken;
}

/** The Aliases field as a list: split at commas and semicolons, extra spaces dropped. */
export const splitAliases = (text: string) =>
  text
    .split(/[,;]/)
    .map(a => a.trim().replace(/[^\S\n\r]+/g, ' '))
    .filter(Boolean);

/**
 * Whether the Aliases field adds a spelling another exercise answers to. Aliases the exercise already had (`kept`)
 * are left alone, so data that already holds a clash can still be saved.
 */
export function addsTakenAlias(text: string, taken: { has(name: string): boolean }, kept: readonly string[] = []) {
  const had = new Set(kept.map(nameKey));
  return splitAliases(text).some(a => !had.has(nameKey(a)) && taken.has(nameKey(a)));
}

/** Validate the form; `taken` holds the `nameKey`s already used by other exercises (`takenNames`). */
export function validateExercise(
  f: ExerciseForm,
  taken: { has(name: string): boolean },
  keptAliases: readonly string[] = [],
): { errors: Partial<Record<keyof ExerciseForm, string>>; value: ExerciseDisplay | null } {
  const errors: Partial<Record<keyof ExerciseForm, string>> = {};
  const name = f.name.trim().replace(/\s+/g, ' ');
  if (!name) errors.name = 'Name is required';
  else if (name.length > 60) errors.name = 'Name is too long (60 characters at most)';
  else if (/[:|\n\r]/.test(name)) errors.name = "Name can't contain : or |";
  else if (taken.has(nameKey(name))) errors.name = 'An exercise with this name already exists';
  const { links, errors: linkErrors } = parseLinks(f.links);
  if (linkErrors.length) errors.links = linkErrors[0] ?? '';
  if (f.kit.length > 60) errors.kit = 'Equipment line is too long';
  const aliases = splitAliases(f.aliases);
  if (aliases.some(a => /[|\n]/.test(a))) errors.aliases = "Aliases can't contain |";
  else if (addsTakenAlias(f.aliases, taken, keptAliases)) errors.aliases = 'Another exercise already uses one of these';
  if (Object.keys(errors).length) return { errors, value: null };
  const e: ExerciseDisplay = {
    name,
    kit: f.kit.trim(),
    side: f.side,
    equipment: f.equipment,
    primaryMuscles: [f.muscle],
    level: f.level as NonNullable<ExerciseDisplay['level']>,
    mechanic: f.mechanic as NonNullable<ExerciseDisplay['mechanic']>,
    category: 'strength',
    aliases,
  };
  if (f.description.trim()) e.description = f.description.trim();
  if (lines(f.cues).length) e.cues = lines(f.cues);
  if (links.length) e.links = links;
  return { errors, value: e };
}

const HEADER = '| Exercise | Aliases | Equipment | Muscles | Main |\n|---|---|---|---|---|\n';
const row = (id: string, e: ExerciseDisplay) =>
  `| ${id} | ${(e.aliases ?? []).join('; ')} | ${e.equipment ?? ''} | ${(e.primaryMuscles ?? []).join('; ')} | no |`;

/** Add or replace this exercise's row in the coach exercises.md table; everything else is left as it is. */
export function upsertExerciseRow(markdown: string | null, id: string, e: ExerciseDisplay): string {
  const md = (markdown ?? HEADER).replace(/\r\n?/g, '\n');
  const ls = md.replace(/\n+$/, '').split('\n');
  const at = ls.findIndex(l => l.startsWith('|') && (l.split('|')[1] ?? '').trim().toLowerCase() === id.toLowerCase());
  if (at >= 0) {
    // Keep the coach's own row when the app's columns say the same thing, and always keep its Main column.
    // Also keep it when only app-only fields changed (cues, links, ...), which exercises.md does not hold.
    const was = (ls[at] ?? '')
      .split('|')
      .slice(1, -1)
      .map(c => c.trim());
    const next = row(id, e)
      .split('|')
      .slice(1, -1)
      .map(c => c.trim());
    const norm = (c: string) =>
      c
        .split(';')
        .map(x => x.trim().toLowerCase())
        .filter(Boolean)
        .sort()
        .join(';');
    // The form holds one equipment and one muscle; the coach's lists ("barbell; rack", "quads; glutes; ...")
    // stay as they are while they still include the app's value.
    const has = (list: string, value: string) => !value || norm(list).split(';').includes(norm(value));
    if (has(was[2] ?? '', next[2] ?? '')) next[2] = was[2] ?? '';
    if ((e.primaryMuscles ?? []).every(m => has(was[3] ?? '', m))) next[3] = was[3] ?? '';
    if (was[4]) next[4] = was[4];
    if ([1, 2, 3].every(i => norm(was[i] ?? '') === norm(next[i] ?? ''))) return markdown ?? md;
    ls[at] = `| ${next.join(' | ')} |`;
  } else {
    let last = ls.length - 1;
    while (last > 0 && !(ls[last] ?? '').startsWith('|')) last--;
    ls.splice(last + 1, 0, row(id, e));
  }
  return ls.join('\n') + '\n';
}

export function removeExerciseRow(markdown: string, id: string): string {
  const out = markdown
    .replace(/\r\n?/g, '\n')
    .split('\n')
    .filter(l => !(l.startsWith('|') && (l.split('|')[1] ?? '').trim().toLowerCase() === id.toLowerCase()));
  return out.join('\n');
}
