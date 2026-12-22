import { describe, expect, it } from 'vitest';
import type { SyncState } from '../../shared/sync';
import { conflictRows, copyRows, shortPath, syncStatus } from './syncStatus';

const state = (patch: Partial<SyncState> = {}): SyncState => ({
  head: null,
  manifest: {},
  pending: {},
  conflicts: {},
  reasons: {},
  allowed: {},
  lastSync: null,
  lastError: null,
  ...patch,
});

describe('syncStatus', () => {
  it('is synced when nothing waits, with its last time', () => {
    const status = syncStatus(state({ lastSync: '2026-12-01T10:30:00.000Z' }), false);
    expect(status.kind).toBe('synced');
    expect(status.intent).toBe('success');
    expect(status.lines[0]).toBe('Everything is synced.');
    expect(status.lines[1]).toMatch(/^Last synced .*\.$/);
  });

  it('says it has not synced yet when it never did', () => {
    expect(syncStatus(state(), false).lines).toEqual(['Everything is synced.', 'Not synced yet.']);
  });

  it('is waiting with the count of changes, singular and plural', () => {
    expect(syncStatus(state({ pending: { 'a.md': null } }), false).lines[0]).toBe('1 change waiting to sync.');
    const two = syncStatus(state({ pending: { 'a.md': null, 'b.md': null } }), false);
    expect(two.kind).toBe('waiting');
    expect(two.lines[0]).toBe('2 changes waiting to sync.');
  });

  it('is a warning with the number of files to settle when there is a conflict', () => {
    const status = syncStatus(state({ conflicts: { 'a.md': 'x' }, pending: { 'b.md': null } }), false);
    expect(status.kind).toBe('conflict');
    expect(status.intent).toBe('warning');
    expect(status.lines.slice(0, 2)).toEqual(['1 file needs you to pick a copy.', '1 change waiting to sync.']);
    expect(syncStatus(state({ conflicts: { 'a.md': 'x', 'b.md': 'y' } }), false).lines[0]).toBe(
      '2 files need you to pick a copy.',
    );
  });

  it('is an error with GitHub or the network’s words when the last sync failed', () => {
    const status = syncStatus(state({ lastError: 'GitHub could not be reached.' }), false);
    expect(status.kind).toBe('unreachable');
    expect(status.intent).toBe('error');
    expect(status.error).toBe('GitHub could not be reached.');
  });

  it('puts a conflict before an error, and syncing before both', () => {
    const both = state({ conflicts: { 'a.md': 'x' }, lastError: 'offline' });
    expect(syncStatus(both, false).kind).toBe('conflict');
    expect(syncStatus(both, true).kind).toBe('syncing');
  });
});

describe('conflictRows', () => {
  it('names each file without its athlete folder, with the reason the sync gave or the usual one', () => {
    const rows = conflictRows(
      state({
        conflicts: { 'athletes/me/log/2026-12-01.md': 'abc', 'exercises.md': null },
        reasons: { 'exercises.md': 'A damaged file.' },
      }),
    );
    expect(rows).toEqual([
      {
        path: 'athletes/me/log/2026-12-01.md',
        name: 'log/2026-12-01.md',
        title: "log/2026-12-01.md wasn't synced",
        reason: 'Changed on GitHub and here, on the same lines.',
      },
      { path: 'exercises.md', name: 'exercises.md', title: "exercises.md wasn't synced", reason: 'A damaged file.' },
    ]);
  });
});

describe('copyRows', () => {
  it('labels each copy with its file and when it was set aside', () => {
    const rows = copyRows([{ file: 'f1', path: 'athletes/me/log/2026-12-01.md', at: '2026-12-02T09:00:00.000Z' }]);
    expect(rows).toHaveLength(1);
    expect(rows[0]!.file).toBe('f1');
    expect(rows[0]!.label).toMatch(/^log\/2026-12-01\.md, set aside .+/);
  });
});

describe('shortPath', () => {
  it('only drops an athlete folder at the start', () => {
    expect(shortPath('athletes/paul/profile.md')).toBe('profile.md');
    expect(shortPath('.coach.json')).toBe('.coach.json');
  });
});
