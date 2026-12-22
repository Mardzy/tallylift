// Shared by the store tests: load a data folder into memory, and the coach plugin's own log grammar.
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { memoryFs } from '../lib/store/memory-fs.ts';
import { createFsStore } from '../lib/store/fs-store.ts';
import type { DataFs } from '../lib/store/fs-store.ts';
import type { ExerciseNames } from '../lib/types.ts';

export const SAMPLE = fileURLToPath(new URL('../sample-data', import.meta.url));
/** Anonymised copies of the shapes in the `training` repo (log, program, profile, exercises.md). */
export const FIXTURES = fileURLToPath(new URL('./fixtures/coach', import.meta.url));

/** Every file under a folder, as relative path → text. */
export function readTree(root: string): Record<string, string> {
  const out: Record<string, string> = {};
  const walk = (dir: string) => {
    for (const name of readdirSync(dir)) {
      const p = join(dir, name);
      if (statSync(p).isDirectory()) walk(p);
      else out[relative(root, p).split('\\').join('/')] = readFileSync(p, 'utf8');
    }
  };
  walk(root);
  return out;
}

export const NAMES: ExerciseNames = {};

/** A store over an in-memory copy of a folder; `files` is what is "on disk". */
export function storeOver(files: Record<string, string>) {
  const fs = memoryFs(files);
  return { fs, store: createFsStore(fs, NAMES) };
}

/** A DataFs that yields between every call, so interleaved async writes show up as they would on a real disk. */
export function slowFs(fs: DataFs): DataFs {
  const tick = <T>(v: Promise<T>) => new Promise<T>(r => setTimeout(() => r(v), 1));
  return {
    readText: p => tick(fs.readText(p)),
    writeText: (p, t) => tick(fs.writeText(p, t)),
    list: d => tick(fs.list(d)),
    listDirs: d => tick(fs.listDirs(d)),
    exists: p => tick(fs.exists(p)),
    mkdirp: d => tick(fs.mkdirp(d)),
    remove: p => tick(fs.remove(p)),
  };
}

// ---- The coach plugin's log grammar --------------------------------------------------------------
// Mirrors the plugin's scripts/lib/parse-sets.mjs and parse-log.mjs (MIT, coach plugin) closely enough
// to catch anything the app writes that the coach's `validate` would reject.

const X = '[xXхХ*]';
const SET_RE = new RegExp(
  `^(\\d+(?:\\.\\d+)?|BW(?:[+-]\\d+(?:\\.\\d+)?)?)\\s*${X}\\s*(\\d+)(?:\\s*${X}\\s*(\\d+))?(?:\\s*@\\s*(\\d{1,2}(?:\\.5)?))?$`,
  'i',
);
const NOTE_SEP = /\s+(?:—|--|–)\s+/;
const MISS_RE = /\((?:срыв|miss)\s*:\s*([^)]+)\)\s*$/i;
const STATUSES = ['planned', 'done', 'skipped'];

/** Errors the coach would report for one `## Actual` line. */
export function coachLineErrors(line: string): string[] {
  const t = line.trim();
  if (!t.startsWith('- ')) return [`not a "- " item: ${line}`];
  const body = t.slice(2);
  const colon = body.indexOf(':');
  if (colon <= 0) return [`no exercise name: ${line}`];
  let rest = body
    .slice(colon + 1)
    .trim()
    .split(NOTE_SEP)[0]!
    .trim();
  const miss = MISS_RE.exec(rest);
  if (miss) rest = rest.slice(0, miss.index).trim();
  const errors: string[] = [];
  for (const token of rest
    .split(',')
    .map(s => s.trim())
    .filter(Boolean)) {
    const m = SET_RE.exec(token);
    if (!m) errors.push(`cannot parse set "${token}" in: ${line}`);
    else if (Number(m[2]) < 1 || Number(m[2]) > 100) errors.push(`implausible reps "${token}"`);
    else if (!/^BW/i.test(m[1]!) && Number(m[1]) > 1000) errors.push(`implausible load "${token}"`);
  }
  if (!rest) errors.push(`no sets: ${line}`);
  return errors;
}

/** Errors the coach would report for a whole log file. */
export function coachLogErrors(markdown: string): string[] {
  const errors: string[] = [];
  const lines = markdown.split('\n');
  if (lines[0] !== '---') return ['no front matter'];
  const close = lines.indexOf('---', 1);
  const meta = Object.fromEntries(
    lines.slice(1, close).map(l => [l.slice(0, l.indexOf(':')).trim(), l.slice(l.indexOf(':') + 1).trim()]),
  );
  for (const k of ['date', 'session', 'status']) if (!meta[k]) errors.push(`missing ${k}`);
  if (meta.status && !STATUSES.includes(meta.status)) errors.push(`unknown status "${meta.status}"`);
  let section = '';
  const actual: string[] = [];
  for (const l of lines.slice(close + 1)) {
    const h = l.match(/^## (.+?)\s*$/);
    if (h) section = h[1]!;
    else if (section === 'Actual' && l.trim()) actual.push(l);
  }
  for (const l of actual) errors.push(...coachLineErrors(l));
  if (meta.status === 'done' && !actual.length && !/^## Cardio\s*$/m.test(markdown))
    errors.push('status is done but the actual section has no entry');
  return errors;
}
