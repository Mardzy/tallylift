import { mkdtempSync, readdirSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { createFsStore } from '../store/fs-store.ts';
import { memoryFs } from '../store/memory-fs.ts';
import { nodeFs } from '../store/node-fs.ts';
import { NAMES } from '../../test/store-helpers.ts';
import { createUndoJournal, mergeChanges, revert } from './undo.ts';

describe('revert', () => {
  it('writes back, removes created files and recreates removed ones, byte for byte', async () => {
    const fs = memoryFs({ 'a.md': 'new a\r\n', 'b.md': 'made' });
    const outcome = await revert(fs, [
      { path: 'a.md', before: 'old a\r\n\u00a0', after: 'new a\r\n' },
      { path: 'b.md', before: null, after: 'made' },
      { path: 'x/c.md', before: 'gone', after: null },
    ]);
    expect(outcome).toEqual({ ok: true });
    expect(fs.files).toEqual({ 'a.md': 'old a\r\n\u00a0', 'x/c.md': 'gone' });
  });

  it('writes nothing when any file changed since', async () => {
    const fs = memoryFs({ 'a.md': 'new a', 'b.md': 'edited elsewhere' });
    const outcome = await revert(fs, [
      { path: 'a.md', before: 'old a', after: 'new a' },
      { path: 'b.md', before: 'old b', after: 'new b' },
    ]);
    expect(outcome).toEqual({ ok: false, code: 'stale', path: 'b.md' });
    expect(fs.files).toEqual({ 'a.md': 'new a', 'b.md': 'edited elsewhere' });
  });
});

describe('mergeChanges', () => {
  it('keeps the first before and the last after per file, and drops files that end as they began', () => {
    expect(
      mergeChanges([
        { path: 'a', before: '1', after: '2' },
        { path: 'b', before: null, after: 'x' },
        { path: 'a', before: '2', after: '3' },
        { path: 'b', before: 'x', after: null },
      ]),
    ).toEqual([{ path: 'a', before: '1', after: '3' }]);
  });
});

describe('undo journal', () => {
  it('undoes once, then the id is not_found', async () => {
    const fs = memoryFs({ 'a.md': 'new' });
    const journal = createUndoJournal(fs);
    const id = journal.record([{ path: 'a.md', before: 'old', after: 'new' }]);
    expect(id).not.toBeNull();
    expect(await journal.undo(id!)).toEqual({ ok: true, files: ['a.md'] });
    expect(fs.files['a.md']).toBe('old');
    expect(await journal.undo(id!)).toEqual({ ok: false, code: 'not_found' });
  });

  it('records nothing for a write that changed nothing', () => {
    expect(createUndoJournal(memoryFs()).record([])).toBeNull();
  });

  it('keeps a stale action undoable once the file is back to what the agent wrote', async () => {
    const fs = memoryFs({ 'a.md': 'new' });
    const journal = createUndoJournal(fs);
    const id = journal.record([{ path: 'a.md', before: 'old', after: 'new' }])!;
    fs.files['a.md'] = 'other';
    expect(await journal.undo(id)).toEqual({ ok: false, code: 'stale', path: 'a.md' });
    fs.files['a.md'] = 'new';
    expect((await journal.undo(id)).ok).toBe(true);
  });
});

describe('undo on a real folder', () => {
  let root = '';
  afterEach(() => rmSync(root, { recursive: true, force: true }));

  it('leaves an empty folder behind, which every reader treats as no files', async () => {
    root = mkdtempSync(join(tmpdir(), 'tallylift-undo-'));
    const fs = nodeFs(root);
    const store = createFsStore(fs, NAMES);
    const text = '# Split\n';
    await store.restoreSplit('sam', 'push.md', text);
    await revert(fs, [{ path: 'athletes/sam/splits/push.md', before: null, after: text }]);
    expect(readdirSync(join(root, 'athletes/sam/splits'))).toEqual([]);
    expect(await store.listSplits('sam')).toEqual([]);
  });
});
