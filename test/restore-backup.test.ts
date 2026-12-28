// Restore from a backup, step 2 (#973): which files are written, and what a failure leaves behind.
import { describe, expect, it } from 'vitest';
import { exportZip } from '../lib/export-zip';
import { readBackupZip } from '../lib/import-zip';
import { applyRestore, planRestore, RestoreError } from '../lib/restore-backup';
import { memoryFs } from '../lib/store/memory-fs';

const DAY = 'athletes/sam/log/2026-01-02.md';
const files = (entries: Record<string, string>) => Object.entries(entries).map(([path, text]) => ({ path, text }));

const plan = async (now: Record<string, string>, backup: Record<string, string>) => {
  const result = await planRestore(memoryFs(now), files(backup));
  if (!result.ok) throw new Error(result.error);
  return result.plan;
};

describe('planRestore', () => {
  it('counts what is new and what differs, and leaves out what is the same', async () => {
    const now = { 'exercises.md': 'old', 'gym.md': 'same' };
    const result = await plan(now, { 'exercises.md': 'new', 'gym.md': 'same', [DAY]: 'day' });
    expect(result).toMatchObject({ replaced: 1, added: 1, days: 1 });
    expect(result.writes.map(f => f.path)).toEqual(['exercises.md', DAY]);
  });

  it("writes only the app's data and the conflict copies of a picked folder's backup", async () => {
    const copy = '.tallylift/conflicts/2026-01-02T10-00-00Z__gym.md';
    const result = await plan({}, { 'README.md': 'x', 'coach-ui/render.mjs': 'x', [DAY]: 'day', [copy]: 'c' });
    expect(result.writes.map(f => f.path)).toEqual([DAY, copy]);
  });

  it.each([
    ['athletes/sam/splits/Pull.md', 'athletes/sam/splits/pull.md'],
    ['athletes/sam/a', 'athletes/Sam/a/b.md'],
    ['athletes/sam/notes.md', 'athletes/sam/notes.md.'],
  ])('refuses names a disk may treat as one: %s and %s', async (a, b) => {
    const result = await planRestore(memoryFs(), files({ [a]: '1', [b]: '2' }));
    expect(result).toMatchObject({ ok: false, error: 'name_clash' });
  });

  it('brings an exported folder back exactly', async () => {
    const source = { '.coach.json': '{}', [DAY]: '\uFEFF---\r\ndate: 2026-01-02\r\n---\r\n', 'exercises.md': 'Жим' };
    const backup = readBackupZip((await exportZip(memoryFs(source))).bytes);
    if (!backup.ok) throw new Error(backup.error);
    const target = memoryFs();
    const result = await planRestore(target, backup.files);
    if (!result.ok) throw new Error(result.error);
    await applyRestore(target, result.plan.writes);
    expect(target.files).toEqual(source);
  });
});

describe('applyRestore', () => {
  const failingAt = (path: string, now: Record<string, string>) => {
    const fs = memoryFs(now);
    const write = fs.writeText;
    let failed = false;
    fs.writeText = async (p, text) => {
      if (p === path && !failed) {
        failed = true;
        throw new Error('disk full');
      }
      await write(p, text);
    };
    return fs;
  };

  it('puts every file back when a write fails part way', async () => {
    const fs = failingAt('gym.md', { 'exercises.md': 'old', 'gym.md': 'gym' });
    const writes = files({ 'exercises.md': 'new', [DAY]: 'day', 'gym.md': 'new gym' });
    await expect(applyRestore(fs, writes)).rejects.toMatchObject({ message: 'disk full', undone: true });
    expect(fs.files).toEqual({ 'exercises.md': 'old', 'gym.md': 'gym' });
  });

  it('says so when a file could not be put back', async () => {
    const fs = failingAt('gym.md', {});
    fs.remove = async () => {
      throw new Error('locked');
    };
    const error = await applyRestore(fs, files({ [DAY]: 'day', 'gym.md': 'g' })).catch((e: unknown) => e);
    expect(error).toBeInstanceOf(RestoreError);
    expect((error as RestoreError).undone).toBe(false);
  });
});

describe('days that would lose something (#1004)', () => {
  const day = (actual: string, rest = '') => `---\ndate: 2026-01-02\n---\n\n## Actual\n${actual}\n${rest}`;
  const losing = async (now: string, backup: string) => (await plan({ [DAY]: now }, { [DAY]: backup })).losing;

  it.each([
    ['a set logged since', day('- Squat: 100x5, 100x5'), day('- Squat: 100x5')],
    ['a warm-up logged since', day('- Squat: 100x5', '\n## Warmup\n- Squat: 60x5\n'), day('- Squat: 100x5')],
    ['a warm-up a working set would match', day('', '\n## Warmup\n- Squat: 60x5\n'), day('- Squat: 60x5')],
    [
      'a superset made since',
      day('', '\n## Plan\n- Squat: 100 x 5 — superset A\n- Row: 40 x 8 — superset A\n'),
      day('', '\n## Plan\n- Squat: 100 x 5\n- Row: 40 x 8\n'),
    ],
    ['a note on a warm-up', day('', '\n## Warmup\n- Squat: 60x5 — slow\n'), day('', '\n## Warmup\n- Squat: 60x5\n')],
    ['a set corrected since', day('- Squat: 105x5'), day('- Squat: 100x5')],
    ['a note added since', day('- Squat: 100x5 — deep'), day('- Squat: 100x5')],
    ['an activity added since', day('', '## Cardio\n- Run: 30 min\n'), day('')],
    ['an activity under a Russian heading', day('', '## Кардио\n- Бег 30 мин\n'), day('')],
  ])('names a day with %s', async (_, now, backup) => {
    expect(await losing(now, backup)).toEqual(['2026-01-02']);
  });

  it('says nothing when the backup only has more', async () => {
    expect(await losing(day('- Squat: 100x5'), day('- Squat: 100x5, 100x5'))).toEqual([]);
  });
});

describe('leftovers of the sample data (#1004)', () => {
  const now = { 'exercises.md': 'sample', [DAY]: 'sample', 'athletes/me/log/2026-01-02.md': 'mine' };

  it('removes the named files the backup has none of, under any spelling', async () => {
    const fs = memoryFs(now);
    const backup = files({ 'athletes/Sam/log/2026-01-02.md': 'theirs' });
    const leftovers = ['exercises.md', DAY, 'gym.md'].map(path => ({ path, bundled: '' }));
    const result = await planRestore(fs, backup, leftovers);
    expect(result).toMatchObject({ ok: true, plan: { removes: ['exercises.md'] } });
  });

  it('names a removed day only when more was logged than the sample came with', async () => {
    const bundled = '## Actual\n- Squat: 100x5\n';
    const added = 'athletes/sam/log/2026-01-09.md';
    const fs = memoryFs({ [DAY]: bundled, [added]: bundled });
    const leftovers = [
      { path: DAY, bundled },
      { path: added, bundled: '' },
    ];
    const result = await planRestore(fs, files({ 'gym.md': 'g' }), leftovers);
    expect(result).toMatchObject({ plan: { removes: [DAY, added], losing: ['2026-01-09'] } });
  });

  it('puts a removed file back when a later removal fails', async () => {
    const fs = memoryFs(now);
    const remove = fs.remove;
    fs.remove = async path => {
      if (path === DAY) throw new Error('locked');
      await remove(path);
    };
    await expect(applyRestore(fs, [], ['exercises.md', DAY])).rejects.toMatchObject({ undone: true });
    expect(fs.files).toEqual(now);
  });
});
