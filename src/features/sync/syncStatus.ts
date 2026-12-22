import { formatDate } from '../../../lib/dates';
import type { SyncState } from '../../shared/sync';
import { strings } from './strings';

export type SyncStatusKind = 'syncing' | 'conflict' | 'unreachable' | 'waiting' | 'synced';

export interface SyncStatus {
  kind: SyncStatusKind;
  /** The `MessageBar` intent: success, info, warning or error. */
  intent: 'success' | 'info' | 'warning' | 'error';
  /** The sentences the bar shows, in order. */
  lines: string[];
  /** GitHub's or the network's own words for why a sync failed, when it did. */
  error: string | null;
}

/** An ISO time as "Dec 22, 3:04 PM": the date as the app shows dates, then the time of day. */
export function formatWhen(iso: string): string {
  return `${formatDate(iso.slice(0, 10))}, ${new Date(iso).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })}`;
}

/** A data file without its athlete folder: `athletes/me/log/2026-12-01.md` is `log/2026-12-01.md`. */
export const shortPath = (path: string): string => path.replace(/^athletes\/[^/]+\//, '');

function kindOf(state: SyncState, busy: boolean): SyncStatusKind {
  if (busy) return 'syncing';
  if (Object.keys(state.conflicts).length > 0) return 'conflict';
  if (state.lastError) return 'unreachable';
  if (Object.keys(state.pending).length > 0) return 'waiting';
  return 'synced';
}

const INTENT: Record<SyncStatusKind, SyncStatus['intent']> = {
  syncing: 'info',
  conflict: 'warning',
  unreachable: 'error',
  waiting: 'info',
  synced: 'success',
};

/** What the sync screen says about the sync now: one kind, and the sentences that go with it. */
export function syncStatus(state: SyncState, busy: boolean): SyncStatus {
  const kind = kindOf(state, busy);
  const conflicts = Object.keys(state.conflicts).length;
  const pending = Object.keys(state.pending).length;
  const lines: string[] = [];
  if (kind === 'syncing') lines.push(strings.status.syncing);
  if (conflicts > 0) lines.push(strings.status.conflicts(conflicts));
  if (pending > 0) lines.push(strings.status.pending(pending));
  if (kind === 'synced') lines.push(strings.status.synced);
  lines.push(state.lastSync ? strings.status.lastSynced(formatWhen(state.lastSync)) : strings.status.neverSynced);
  return { kind, intent: INTENT[kind], lines, error: state.lastError };
}

export interface ConflictRow {
  path: string;
  /** The file as shown, without its athlete folder. */
  name: string;
  title: string;
  reason: string;
}

/** The files held back, each with why. */
export function conflictRows(state: SyncState): ConflictRow[] {
  return Object.keys(state.conflicts).map(path => ({
    path,
    name: shortPath(path),
    title: strings.conflicts.title(shortPath(path)),
    reason: state.reasons[path] ?? strings.conflicts.reason,
  }));
}

export interface CopyRow {
  file: string;
  /** The data file it is a version of, as shown. */
  name: string;
  label: string;
}

/** The set-aside copies, newest first as the sync gives them. */
export function copyRows(copies: readonly { file: string; path: string; at: string }[]): CopyRow[] {
  return copies.map(copy => ({
    file: copy.file,
    name: shortPath(copy.path),
    label: strings.copies.label({ file: shortPath(copy.path), when: formatWhen(copy.at) }),
  }));
}
