// Restore from a backup, step 1 (#972): read a zip made by Export my data and check all of it, so nothing is written
// from a zip that is damaged, unrelated or unsafe. Only what `export-zip.ts` writes is read: stored entries.
import { crc32, isWanted } from './export-zip.ts';
import { COPIES, inDataScope } from './store/synced-fs.ts';

export type BackupError =
  /** Not a zip file, or cut short. */
  | 'not_a_zip'
  /** A zip whose contents don't match its own index or checksums. */
  | 'damaged'
  /** A zip, but not one Export my data made. */
  | 'not_a_backup'
  /** A name that would land outside the data folder. */
  | 'unsafe_path';

export interface BackupFile {
  /** Relative to the data folder, with forward slashes. */
  path: string;
  text: string;
}

export type BackupResult = { ok: true; files: BackupFile[] } | { ok: false; error: BackupError; path?: string };

class Refused extends Error {
  constructor(
    readonly code: BackupError,
    readonly path?: string,
  ) {
    super(code);
  }
}

const APP_DIR = '.tallylift';
const END_SIZE = 22;
const ENTRY_SIZE = 46;
const LOCAL_SIZE = 30;

/**
 * No leading slash, backslash, drive letter, control character or empty segment, and no segment of only dots and
 * spaces (`..`, and the forms Windows trims down to it).
 */
const isSafePath = (path: string) =>
  !/[\\\u0000-\u001f]/.test(path) && path.split('/').every(part => !/^[. ]*$/.test(part) && !/^[a-z]:/i.test(part));

/**
 * The app's own folder under another spelling (`.TallyLift`, `.tallylift.`), which macOS and Windows would write into
 * the real one. Only the exact conflict copies folder may be restored there.
 */
const isAppState = (path: string) =>
  path
    .split('/')[0]!
    .toLowerCase()
    .replace(/[. ]+$/, '') === APP_DIR && !path.startsWith(`${COPIES}/`);

function decode(bytes: Uint8Array, path?: string): string {
  try {
    // ignoreBOM keeps a byte order mark in the text, so the file comes back byte for byte.
    return new TextDecoder('utf-8', { fatal: true, ignoreBOM: true }).decode(bytes);
  } catch {
    throw new Refused('damaged', path);
  }
}

/** One central directory record and the file it points at. Returns null for a folder entry. */
function readEntry(bytes: Uint8Array, v: DataView, at: number, dirStart: number) {
  if (at + ENTRY_SIZE > bytes.length || v.getUint32(at, true) !== 0x02014b50) throw new Refused('damaged');
  const nameLength = v.getUint16(at + 28, true);
  const next = at + ENTRY_SIZE + nameLength + v.getUint16(at + 30, true) + v.getUint16(at + 32, true);
  // The index ends where the end record begins, so no record may reach into it.
  if (next > bytes.length - END_SIZE) throw new Refused('damaged');
  const name = decode(bytes.subarray(at + ENTRY_SIZE, at + ENTRY_SIZE + nameLength));
  const folder = name.endsWith('/');
  const path = folder ? name.slice(0, -1) : name;
  if (!isSafePath(path)) throw new Refused('unsafe_path', name);
  const size = v.getUint32(at + 24, true);
  if (folder && size === 0) return { next, size, file: null };
  // Bit 0 of the flags is encryption; method 0 is "stored". Export makes neither encrypted nor compressed entries.
  const encrypted = v.getUint16(at + 8, true) % 2 === 1;
  if (folder || encrypted || v.getUint16(at + 10, true) !== 0 || !isWanted(path) || isAppState(path)) {
    throw new Refused('not_a_backup', path);
  }
  const local = v.getUint32(at + 42, true);
  if (local + LOCAL_SIZE > dirStart || v.getUint32(local, true) !== 0x04034b50) throw new Refused('damaged', path);
  const localNameLength = v.getUint16(local + 26, true);
  const start = local + LOCAL_SIZE + localNameLength + v.getUint16(local + 28, true);
  const localName = decode(bytes.subarray(local + LOCAL_SIZE, local + LOCAL_SIZE + localNameLength), path);
  if (localName !== name || size !== v.getUint32(at + 20, true) || start + size > dirStart) {
    throw new Refused('damaged', path);
  }
  const data = bytes.subarray(start, start + size);
  if (crc32(data) !== v.getUint32(at + 16, true)) throw new Refused('damaged', path);
  return { next, size, file: { path, text: decode(data, path) } };
}

/**
 * A name used twice, or used both as a file and as a folder, could not be written back as it is. With a `/` after
 * every name, either case sorts next to a name that starts with it.
 */
function checkNames(files: BackupFile[]): void {
  const keys = files.map(f => `${f.path}/`).sort();
  for (let i = 1; i < keys.length; i++) {
    if (keys[i]!.startsWith(keys[i - 1]!)) throw new Refused('damaged', keys[i]!.slice(0, -1));
  }
}

function read(bytes: Uint8Array): BackupFile[] {
  const v = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  // Export writes no zip comment, so the end record is the last 22 bytes.
  const end = bytes.length - END_SIZE;
  if (end < 0 || v.getUint32(end, true) !== 0x06054b50) throw new Refused('not_a_zip');
  const count = v.getUint16(end + 10, true);
  const dirStart = v.getUint32(end + 16, true);
  if (dirStart + v.getUint32(end + 12, true) !== end) throw new Refused('damaged');
  const files: BackupFile[] = [];
  let at = dirStart;
  let total = 0;
  for (let i = 0; i < count; i++) {
    const entry = readEntry(bytes, v, at, dirStart);
    at = entry.next;
    total += entry.size;
    // Stored files can't add up to more than the zip unless entries share bytes.
    if (total > bytes.length) throw new Refused('damaged');
    if (entry.file) files.push(entry.file);
  }
  if (at !== end) throw new Refused('damaged');
  checkNames(files);
  if (!files.some(f => inDataScope(f.path) || f.path.startsWith(`${COPIES}/`))) throw new Refused('not_a_backup');
  return files;
}

/** Reads and checks a backup zip. Writes nothing: either every file comes back, or a code saying why none does. */
export function readBackupZip(bytes: Uint8Array): BackupResult {
  try {
    return { ok: true, files: read(bytes) };
  } catch (error) {
    if (!(error instanceof Refused)) throw error;
    return { ok: false, error: error.code, ...(error.path === undefined ? {} : { path: error.path }) };
  }
}
