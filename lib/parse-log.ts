// Parse one coach log file (athletes/<id>/log/YYYY-MM-DD.md).
// Pure functions, no file access, so they are easy to test.
//
// A log looks like:
//   ---
//   session: Pull A
//   status: done
//   ---
//   ## Plan
//   - Underhand Lat Pulldown: 85 x 9+, 70 x 10, 70 x AMRAP after 30 s
//   ## Actual
//   - Underhand Lat Pulldown: 85x9, 70x10, 70x6 — text after a dash is a note
import type { ExerciseLine, LogSet, ParsedLog } from "./types.ts";

/**
 * One set group inside a line. The "x" can be x, ×, Cyrillic х or *.
 *   "85 x 9+"  "70×AMRAP"  "80x10x3" (3 sets)  "BW+10x8"  "BW x 12"
 */
const SET =
  /(BW(?:\s*[+-]\s*\d+(?:\.\d+)?)?|\d+(?:\.\d+)?)\s*[x×х*]\s*(\d+\+?|amrap|max)(?:\s*[x×х*]\s*(\d+)(?!\s*[x×х*]))?/gi;

/** A note starts at " — ", " – ", " -- " or " - " and never holds sets. */
const NOTE = /\s+(?:—|–|--?)\s+/;

/**
 * The coach's miss marker, "(miss: 3rd at 60x5)" or "(срыв: ...)", only recognised at the end of the sets
 * (before any note). It describes the line's last set and never holds sets of its own: the coach's validator
 * strips it before reading the sets, and so does everything here.
 */
export const MISS = /\s*\((?:срыв|miss)\s*:[^)]*\)\s*$/i;

/** A front-matter field, e.g. `session: Pull A`. */
export function field(markdown: string, name: string): string | undefined {
  return markdown.match(new RegExp(`^${name}:\\s*(.+)$`, "m"))?.[1]?.trim();
}

/** The text under a "## Name" heading, up to the next heading. */
export function section(markdown: string, name: string): string {
  const after = markdown.split(new RegExp(`^## ${name}\\s*$`, "m"))[1] ?? "";
  return after.split(/^## /m)[0] ?? "";
}

/** The sets in the part of a line before any note and miss marker. */
export function parseSets(text: string): LogSet[] {
  const sets: LogSet[] = [];
  for (const [, load = "", reps = "", times] of (text.split(NOTE)[0] ?? "").replace(MISS, "").matchAll(SET)) {
    const set = { load: load.replace(/\s+/g, "").replace(/^bw/i, "BW"), reps };
    for (let i = 0; i < Number(times ?? 1); i++) sets.push({ ...set });
  }
  return sets;
}

/** The exercise lines of one section. */
export function exerciseLines(markdown: string, name: string): ExerciseLine[] {
  const lines: ExerciseLine[] = [];
  for (const line of section(markdown, name).split("\n")) {
    const m = line.match(/^-\s*([^:]+):\s*(.+)$/);
    if (m) lines.push({ exercise: (m[1] ?? "").trim(), sets: parseSets(m[2] ?? "") });
  }
  return lines;
}

/** Everything the page needs from one log file. */
export function parseLog(markdown: string): ParsedLog {
  const md = markdown.replace(/\r\n?/g, "\n");
  return {
    session: field(md, "session") || "Session",
    status: field(md, "status") ?? null,
    plan: exerciseLines(md, "Plan"),
    actual: exerciseLines(md, "Actual"),
  };
}

/**
 * Exercise names and aliases from the coach plugin's exercises.md table
 * (`| Exercise | Aliases | ...`, aliases separated by ";"), as lower-case name → canonical name.
 */
export function parseAliases(markdown: string): Map<string, string> {
  const aliases = new Map<string, string>();
  for (const line of markdown.replace(/\r\n?/g, "\n").split("\n")) {
    const [, name = "", others = ""] = line.split("|").map((c) => c.trim());
    if (!line.startsWith("|") || !name || name === "Exercise" || /^-+$/.test(name)) continue;
    for (const alias of [name, ...others.split(";")]) {
      const key = alias.trim().toLowerCase();
      if (key && !aliases.has(key)) aliases.set(key, name);
    }
  }
  return aliases;
}

/** The log with every exercise renamed to its canonical name. */
export function applyAliases(log: ParsedLog, aliases: Map<string, string>): ParsedLog {
  const rename = (lines: ExerciseLine[]) =>
    lines.map((l) => ({ ...l, exercise: aliases.get(l.exercise.toLowerCase()) ?? l.exercise }));
  return { ...log, plan: rename(log.plan), actual: rename(log.actual) };
}
