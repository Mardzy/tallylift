// The note after the dash on a `## Actual` line, which holds the exercise's note and its sets' notes (#964):
//   - Cable Curl: 20x10, 17.5x8 — felt strong; set 2: L8 R10
// The coach plugin reads the whole tail as one note per line, so its validator accepts it. Set notes are
// numbered from 1 within their own line and always come last. Pure functions.
import type { ExerciseLine, RowNotes } from './types.ts';

export interface LineNote {
  /** The exercise's note, "" for none. */
  text: string;
  /** Set notes by 0-based position within the line. */
  sets: Map<number, string>;
}

const DASH = /^\s*(?:—|–|--?)(?:\s+|$)/;
const LAST_SET_NOTE = /(?:^|;)\s*set ([1-9]\d*):([^;]*)$/i;

/** One line of text: a note never holds a line break. */
export const cleanNote = (note: string): string => note.replace(/\s+/g, ' ').trim();

/** `raw` is the tail as written (with its dash) or without it. */
export function parseNote(raw: string): LineNote {
  let text = raw.replace(DASH, '').trim();
  const sets = new Map<number, string>();
  for (let m = text.match(LAST_SET_NOTE); m; m = text.match(LAST_SET_NOTE)) {
    const note = (m[2] ?? '').trim();
    const at = Number(m[1]) - 1;
    if (note && !sets.has(at)) sets.set(at, note);
    text = text.slice(0, m.index).trim();
  }
  // Found from the end, so turned back into the order written.
  return { text, sets: new Map([...sets].reverse()) };
}

/** The tail to write after the sets: "" for no note at all. */
export function formatNote({ text, sets }: LineNote): string {
  const numbered = [...sets]
    .sort(([a], [b]) => a - b)
    // ";" separates set notes, so one can't hold it.
    .map(([at, note]) => `set ${at + 1}: ${cleanNote(note).replace(/;/g, ',')}`);
  const body = [cleanNote(text), ...numbered].filter(Boolean).join('; ');
  return body ? ` — ${body}` : '';
}

/** The notes left when the set at `at` (within the line) is deleted: later ones move up with their sets. */
export function withoutSet({ text, sets }: LineNote, at: number): LineNote {
  const moved = [...sets].filter(([k]) => k !== at).map(([k, v]) => [k > at ? k - 1 : k, v] as const);
  return { text, sets: new Map(moved) };
}

/** An exercise's notes across its lines of one section, sets numbered as the page counts them; undefined for none. */
export function rowNotes(lines: ExerciseLine[], exercise: string): RowNotes | undefined {
  const texts: string[] = [];
  const sets: Record<number, string> = {};
  let offset = 0;
  for (const line of lines.filter(l => l.exercise === exercise)) {
    const note = parseNote(line.note ?? '');
    if (note.text) texts.push(note.text);
    for (const [at, written] of note.sets) if (at < line.sets.length) sets[offset + at] = written;
    offset += line.sets.length;
  }
  const text = texts.join('; ');
  return text || Object.keys(sets).length ? { exercise: text, sets } : undefined;
}
