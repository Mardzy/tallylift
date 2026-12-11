// Write one set into a day's log, in the coach log format (see parse-log.ts).
// Pure: takes the file's text (or null for a new day) and returns the new text.
import { parseSets } from "./parse-log.ts";

export interface SetToLog {
  date: string;
  exercise: string;
  /** kg ("62.5"), or "BW" / "BW+10". */
  load: string;
  /** Reps ("8"; "10+" and "AMRAP" also parse). */
  reps: string;
}

/** A note starts at " — ", " – ", " -- " or " - " (same rule as the parser). */
const NOTE = /\s+(?:—|–|--?)\s+/;

export function addSetToLog(markdown: string | null, { date, exercise, load, reps }: SetToLog): string {
  const name = exercise.trim();
  if (!name || /[:\n]/.test(name)) throw new Error("exercise name is empty or has a colon");
  const text = `${load.trim()}x${reps.trim()}`;
  if (parseSets(text).length !== 1) throw new Error(`"${load}" × "${reps}" is not a set (use e.g. 62.5 and 8)`);

  if (markdown === null) return `---\ndate: ${date}\nsession: Session\nstatus: done\n---\n\n## Actual\n- ${name}: ${text}\n`;

  const lines = markdown.replace(/\r\n?/g, "\n").replace(/\n+$/, "").split("\n");
  const head = lines.findIndex((l) => /^## Actual\s*$/.test(l));
  if (head === -1) return [...lines, "", "## Actual", `- ${name}: ${text}`, ""].join("\n");

  let end = lines.findIndex((l, i) => i > head && /^## /.test(l));
  if (end === -1) end = lines.length;
  // Extend the exercise's last line in this section, ahead of any note.
  for (let i = end - 1; i > head; i--) {
    const m = (lines[i] ?? "").match(/^-\s*([^:]+):\s*(.+)$/);
    if (!m || (m[1] ?? "").trim().toLowerCase() !== name.toLowerCase()) continue;
    const body = m[2] ?? "";
    const note = body.match(NOTE);
    const at = note?.index ?? body.length;
    lines[i] = `- ${(m[1] ?? "").trim()}: ${body.slice(0, at)}, ${text}${body.slice(at)}`;
    return lines.join("\n") + "\n";
  }
  // New exercise: after the section's last line with content.
  let last = end - 1;
  while (last > head && !(lines[last] ?? "").trim()) last--;
  lines.splice(last + 1, 0, `- ${name}: ${text}`);
  return lines.join("\n") + "\n";
}
