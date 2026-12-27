// The coach `athletes/<id>/program.md`: a split (title, description, rotation) and its sessions.
//
//   # Program: <split name>
//   <optional description>
//   ## Meta
//   - rotation: Push A → Pull A → Legs, <more text is kept>
//   ## Sessions
//   ### <Session name>
//   <optional description>
//   #### <optional section name>
//   | Exercise | Sets x Reps | Target RPE | Notes |
//   |---|---|---|---|
//   | Cable Curl | 2 x 8-10 | 10 | per side |
//
// Only what the app manages is rewritten: an edited session block, the rotation chain, the title and
// description. Every other line of the file (progression rules, deload rules, other sessions) stays as it was.

import { todayIso } from './dates.ts';

export interface Slot {
  exercise: string;
  /** Free text, e.g. "3 x 6–10". */
  sets: string;
  rpe: string;
  notes: string;
}
export interface Section {
  /** "" for the unnamed (default) section. */
  name: string;
  slots: Slot[];
}
export interface ProgramSession {
  name: string;
  description: string;
  sections: Section[];
  /** Text after the tables, kept as it was. */
  extra: string;
}
export type SplitStatus = 'active' | 'paused' | 'ended';
export interface Rename {
  from: string;
  to: string;
  /** The day of the rename (yyyy-mm-dd). */
  on: string;
}
export interface Program {
  title: string;
  /** `- status:` in Meta. A split with no status line is active. */
  status: SplitStatus;
  description: string;
  rotation: string[];
  sessions: ProgramSession[];
  /** `- renamed:` in Meta: the session renames made so far, oldest first. */
  renamed?: Rename[];
}

export const NEW_PROGRAM = '# Program: My split\n\n## Meta\n- rotation: \n\n## Sessions\n';

// The rotation chain is session names joined by "→"; the text after it (from the first `,` `.` `;` `(` `)`) is kept as
// written. A name holding one of those characters, a "→" or a backslash is written with a backslash in front of each
// (`Legs \(A\)`) and read back without it, so it round-trips. A backslash before any other character is literal.
// (The one thing this cannot tell apart: a hand-written lone backslash right before one of those characters, `A\, more`.
// It reads as an escape; nobody writes that, and a name the app writes always round-trips.)
const SPECIAL = String.raw`\\→,.;()`;
const ATOM = String.raw`(?:\\[${SPECIAL}]|[^${SPECIAL}]|\\)`;
const CHAIN = new RegExp(String.raw`^(\s*)(${ATOM}+(?:\s*→\s*${ATOM}+)*)`);
const CHAIN_ENTRY = new RegExp(String.raw`(?:\\[${SPECIAL}]|[^→\\]|\\)+`, 'g');
const SPECIAL_CHARS = new RegExp(`[${SPECIAL}]`, 'g');
const ESCAPED_CHARS = new RegExp(String.raw`\\([${SPECIAL}])`, 'g');
const escapeEntry = (name: string) => name.replace(SPECIAL_CHARS, '\\$&');
const unescapeEntry = (entry: string) => entry.replace(ESCAPED_CHARS, '$1');
const ROTATION_LINE = /^([ \t]*[-*][ \t]*rotation:[ \t]*)(.*)$/im;

const RENAMED_LINE = /^[ \t]*[-*][ \t]*renamed:[ \t]*(.*)$/im;
const RENAMED_PAIR = new RegExp(String.raw`(?:\\[${SPECIAL}]|[^,\\]|\\)+`, 'g');

/** `Old → New (2026-12-27), Older → Newer (…)`, names escaped as in the rotation chain. */
function parseRenamed(markdown: string): Rename[] {
  const value = markdown.match(RENAMED_LINE)?.[1] ?? '';
  return (value.match(RENAMED_PAIR) ?? []).flatMap(entry => {
    const dated = entry.trim().match(/^(.*?)\s*(?<!\\)\((\d{4}-\d{2}-\d{2})(?<!\\)\)$/);
    const [from, to] = (dated?.[1]?.match(CHAIN_ENTRY) ?? []).map(n => unescapeEntry(n.trim()));
    return from && to ? [{ from, to, on: dated![2]! }] : [];
  });
}

const sameName = (a: string, b: string) => a.toLowerCase() === b.toLowerCase();

function writeRenamed(markdown: string, renames: Rename[]): string {
  const value = renames.map(r => `${escapeEntry(r.from)} → ${escapeEntry(r.to)} (${r.on})`).join(', ');
  return setMetaLine(markdown, 'renamed', value || null);
}

const lines = (md: string) => md.replace(/\r\n?/g, '\n').split('\n');
// Description text is free text, but a line of it that starts like structure (a heading, a table row, a Meta line)
// would be read back as structure. On write such a line gets a backslash after its indent; on read one is removed.
const STRUCTURE = String.raw`(?:#+(?:\s|$)|\||[-*][ \t]*(?:rotation|status|renamed):)`;
const ESCAPE_AT = new RegExp(String.raw`^(\s*)(?=\\*${STRUCTURE})`, 'i');
const UNESCAPE_AT = new RegExp(String.raw`^(\s*)\\(?=\\*${STRUCTURE})`, 'i');
/** Description text safe to write into program.md. */
export const escapeDescription = (s: string) =>
  lines(s)
    .map(l => l.replace(ESCAPE_AT, '$1\\'))
    .join('\n');
/** The description as the person wrote it. */
export const unescapeDescription = (s: string) =>
  lines(s)
    .map(l => l.replace(UNESCAPE_AT, '$1'))
    .join('\n');

const isRow = (l: string) => l.trim().startsWith('|');
const cells = (l: string) =>
  l
    .trim()
    .replace(/^\||\|$/g, '')
    .split('|')
    .map(c => c.trim());

/** [start, end) line range of a `## Name` section (up to the next `## `). */
function range(ls: string[], name: string): [number, number] | null {
  const start = ls.findIndex(l => new RegExp(`^##\\s+${name}\\s*$`, 'i').test(l));
  if (start < 0) return null;
  let end = ls.findIndex((l, i) => i > start && /^##\s/.test(l));
  if (end < 0) end = ls.length;
  return [start, end];
}

function parseSession(name: string, body: string[]): ProgramSession {
  const desc: string[] = [];
  const extra: string[] = [];
  const sections: Section[] = [];
  let cur: Section | null = null;
  let seenTable = false;
  let afterTable = false;
  for (const l of body) {
    const h = l.match(/^####\s+(.*)$/);
    if (h) {
      cur = { name: (h[1] ?? '').trim(), slots: [] };
      sections.push(cur);
      afterTable = false;
      continue;
    }
    if (isRow(l)) {
      const c = cells(l);
      if (/^-+$/.test((c[0] ?? '').replace(/:/g, '')) || (c[0] ?? '').toLowerCase() === 'exercise') {
        seenTable = true;
        continue;
      }
      if (!cur) {
        cur = { name: '', slots: [] };
        sections.push(cur);
      }
      seenTable = true;
      afterTable = false;
      cur.slots.push({ exercise: c[0] ?? '', sets: c[1] ?? '', rpe: c[2] ?? '', notes: c.slice(3).join(' | ') });
    } else if (!l.trim()) {
      if (seenTable) afterTable = true;
      (afterTable ? extra : desc).push(l);
    } else if (seenTable || cur) {
      afterTable = true;
      extra.push(l);
    } else desc.push(l);
  }
  return { name, description: unescapeDescription(desc.join('\n').trim()), sections, extra: extra.join('\n').trim() };
}

export function parseProgram(markdown: string): Program {
  const ls = lines(markdown);
  const h1 = ls.findIndex(l => /^#\s/.test(l));
  const firstH2 = ls.findIndex(l => /^##\s/.test(l));
  const title = h1 >= 0 ? (ls[h1] ?? '').replace(/^#\s+(Program:\s*)?/i, '').trim() : '';
  const description = unescapeDescription(
    ls
      .slice(h1 >= 0 ? h1 + 1 : 0, firstH2 < 0 ? ls.length : firstH2)
      .join('\n')
      .trim(),
  );
  const rot = markdown.match(ROTATION_LINE)?.[2] ?? '';
  const chain = rot.match(CHAIN)?.[2] ?? '';
  const rotation =
    chain.includes('→') || chain.trim()
      ? (chain.match(CHAIN_ENTRY) ?? []).map(s => unescapeEntry(s.trim())).filter(Boolean)
      : [];
  const sessions: ProgramSession[] = [];
  const r = range(ls, 'Sessions');
  if (r) {
    let name: string | null = null;
    let body: string[] = [];
    const flush = () => name !== null && sessions.push(parseSession(name, body));
    for (const l of ls.slice(r[0] + 1, r[1])) {
      const h = l.match(/^###\s+(.*)$/);
      if (h) {
        flush();
        name = (h[1] ?? '').trim();
        body = [];
      } else body.push(l);
    }
    flush();
  }
  const st = markdown.match(/^[ \t]*[-*][ \t]*status:[ \t]*(\w+)/im)?.[1]?.toLowerCase();
  const renamed = parseRenamed(markdown);
  return {
    title,
    status: st === 'paused' || st === 'ended' ? st : 'active',
    description,
    rotation,
    sessions,
    ...(renamed.length ? { renamed } : {}),
  };
}

const clean = (s: string) => s.replace(/\|/g, '/').replace(/\n/g, ' ').trim();

export function serializeSession(s: ProgramSession): string {
  const out = [`### ${s.name}`, ''];
  if (s.description) out.push(escapeDescription(s.description), '');
  for (const sec of s.sections) {
    if (sec.name) out.push(`#### ${sec.name}`, '');
    out.push('| Exercise | Sets x Reps | Target RPE | Notes |', '|---|---|---|---|');
    for (const k of sec.slots)
      out.push(`| ${clean(k.exercise)} | ${clean(k.sets)} | ${clean(k.rpe)} | ${clean(k.notes)} |`);
    out.push('');
  }
  if (s.extra) out.push(s.extra, '');
  return out.join('\n');
}

/**
 * Replace one session (by name), delete it (`next` null), or append it (`name` null). Other lines stay as they were.
 * Renaming a session (`next.name` differs from `name`) renames its places in the rotation too, so the rotation never
 * names a session that does not exist. Dated plans and logged history keep the name they were written with; the
 * rename is noted in Meta so that Next up still counts them (#915).
 */
export function setSession(
  markdown: string,
  name: string | null,
  next: ProgramSession | null,
  today: string = todayIso(),
): string {
  // Saving a session that did not change leaves the file byte for byte as it was (hand-written spacing included).
  if (name !== null && next) {
    const was = parseProgram(markdown).sessions.find(s => s.name === name);
    if (was && JSON.stringify(was) === JSON.stringify(next)) return markdown;
  }
  const ls = lines(markdown.replace(/\n+$/, ''));
  let r = range(ls, 'Sessions');
  if (!r) {
    ls.push('', '## Sessions');
    r = [ls.length - 1, ls.length];
  }
  const [start, end] = r;
  const at =
    name === null
      ? -1
      : ls.findIndex(
          (l, i) =>
            i > start && i < end && new RegExp(`^###\\s+${name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\s*$`).test(l),
        );
  if (name !== null && at < 0) throw new Error(`no session "${name}" in program.md`);
  if (at >= 0) {
    let stop = ls.findIndex((l, i) => i > at && i < end && /^###\s/.test(l));
    if (stop < 0) stop = end;
    ls.splice(at, stop - at, ...(next ? serializeSession(next).replace(/\n+$/, '').split('\n').concat('') : []));
  } else if (next) {
    let last = end;
    while (last > start + 1 && !(ls[last - 1] ?? '').trim()) last--;
    ls.splice(last, end - last, '', ...serializeSession(next).replace(/\n+$/, '').split('\n'), '');
  }
  const out = ls.join('\n').replace(/\n+$/, '') + '\n';
  if (name === null || !next || next.name === name) return out;
  const noted = writeRenamed(out, [...parseRenamed(out), { from: name, to: next.name, on: today }]);
  const rotation = parseProgram(noted).rotation;
  return rotation.includes(name)
    ? setRotation(
        noted,
        rotation.map(entry => (entry === name ? next.name : entry)),
      )
    : noted;
}

/** Delete a session and take every place it holds out of the rotation, so the rotation never names a missing session. */
export function removeSession(markdown: string, name: string): string {
  let out = setSession(markdown, name, null);
  // A rename that led to the deleted session says nothing any more, and its new name may be given to another.
  const renames = parseRenamed(out);
  const kept = renames.filter(r => !sameName(r.to, name));
  if (kept.length !== renames.length) out = writeRenamed(out, kept);
  const rotation = parseProgram(out).rotation;
  return rotation.includes(name)
    ? setRotation(
        out,
        rotation.filter(entry => entry !== name),
      )
    : out;
}

/** Move a session up or down in the file (its order is the order it is listed in). */
export function moveSession(markdown: string, name: string, delta: -1 | 1): string {
  const p = parseProgram(markdown);
  const i = p.sessions.findIndex(s => s.name === name);
  const j = i + delta;
  if (i < 0 || j < 0 || j >= p.sessions.length) return markdown;
  const a = p.sessions[i]!;
  const b = p.sessions[j]!;
  const ls = lines(markdown.replace(/\n+$/, ''));
  const [start, end] = range(ls, 'Sessions')!;
  const heads = ls.map((l, k) => (k > start && k < end && /^###\s/.test(l) ? k : -1)).filter(k => k >= 0);
  const blocks = heads.map((h, k) => ls.slice(h, heads[k + 1] ?? end));
  [blocks[i], blocks[j]] = [blocks[j]!, blocks[i]!];
  void a;
  void b;
  return [...ls.slice(0, heads[0]), ...blocks.flat(), ...ls.slice(end)].join('\n').replace(/\n+$/, '') + '\n';
}

export function setRotation(markdown: string, rotation: string[]): string {
  const value = rotation.map(escapeEntry).join(' → ');
  if (!ROTATION_LINE.test(markdown)) {
    const ls = lines(markdown.replace(/\n+$/, ''));
    const meta = range(ls, 'Meta');
    if (meta) ls.splice(meta[0] + 1, 0, `- rotation: ${value}`);
    else {
      const first = ls.findIndex(l => /^##\s/.test(l));
      ls.splice(first < 0 ? ls.length : first, 0, '## Meta', `- rotation: ${value}`, '');
    }
    return ls.join('\n') + '\n';
  }
  return markdown.replace(ROTATION_LINE, (_m, head: string, old: string) => {
    const m = old.match(CHAIN);
    return (
      head + (m ? value + (/\s+$/.exec(m[0])?.[0] ?? '') + old.slice(m[0].length) : value + (old ? ` ${old}` : ''))
    );
  });
}

/** Change the split's name and description (the H1 and the text under it). */
export function setSplitInfo(markdown: string, title: string, description: string): string {
  const ls = lines(markdown.replace(/\n+$/, ''));
  const h1 = ls.findIndex(l => /^#\s/.test(l));
  const firstH2 = ls.findIndex(l => /^##\s/.test(l));
  const head = [`# Program: ${title}`, '', ...(description.trim() ? [escapeDescription(description.trim()), ''] : [])];
  if (h1 < 0) return [...head, ...ls].join('\n') + '\n';
  ls.splice(h1, (firstH2 < 0 ? ls.length : firstH2) - h1, ...head);
  return ls.join('\n') + '\n';
}

export function validateSession(name: string, existing: string[]): string | null {
  const n = name.trim();
  if (!n) return 'Name is required';
  if (n.length > 50) return 'Name is too long (50 characters at most)';
  if (/[|\n#]/.test(n)) return "Name can't contain | or #";
  if (existing.some(e => e.toLowerCase() === n.toLowerCase())) return 'A session with this name already exists';
  return null;
}

export function validateSlot(k: Slot): string | null {
  if (!k.exercise.trim()) return 'Choose an exercise';
  if (!k.sets.trim()) return 'Sets x reps is required, e.g. 3 x 6–10';
  if (k.sets.length > 200 || k.notes.length > 400) return 'Text is too long';
  return null;
}

/** Set (or, with null, remove) one `- key: value` line in Meta. Everything else stays as it was. */
export function setMetaLine(markdown: string, key: string, value: string | null): string {
  const ls = lines(markdown.replace(/\n+$/, ''));
  const re = new RegExp(`^[ \\t]*[-*][ \\t]*${key}:`, 'i');
  const at = ls.findIndex(l => re.test(l));
  if (at >= 0) {
    if (value === null) ls.splice(at, 1);
    else ls[at] = `- ${key}: ${value}`;
  } else if (value !== null) {
    const meta = range(ls, 'Meta');
    if (meta) ls.splice(meta[0] + 1, 0, `- ${key}: ${value}`);
    else {
      const first = ls.findIndex(l => /^##\s/.test(l));
      ls.splice(first < 0 ? ls.length : first, 0, '## Meta', `- ${key}: ${value}`, '');
    }
  }
  return ls.join('\n') + '\n';
}
