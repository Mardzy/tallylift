// A day's file can change while the app has it open: the coach plugin, another device, a sync.
// Logging must never drop that change; an edit that could hit the wrong set stops with a clear error.
import { describe, expect, test } from 'vitest';
import { createFsStore, StaleLogError } from '../lib/store/fs-store.ts';
import { memoryFs } from '../lib/store/memory-fs.ts';
import { FIXTURES, NAMES, readTree, slowFs } from './store-helpers.ts';

const PATH = 'athletes/alex/log/2026-12-12.md';
const setup = () => {
  const mem = memoryFs(readTree(FIXTURES));
  return { mem, store: createFsStore(slowFs(mem), NAMES) };
};

describe('a day changed since it was read', () => {
  test('adding a set keeps a line the coach added meanwhile', async () => {
    const { mem, store } = setup();
    await store.readLogs('alex');
    mem.files[PATH] += '\n## Notes\nAdded by the coach.\n';
    await store.appendSet('alex', '2026-12-12', 'Underhand Lat Pulldown', '65', '5');
    expect(mem.files[PATH]).toContain('Added by the coach.');
    expect(mem.files[PATH]).toContain('65x6, 65x5 — set 3');
  });

  test('editing a set keeps a change to another exercise', async () => {
    const { mem, store } = setup();
    await store.readLogs('alex');
    mem.files[PATH] = mem.files[PATH]!.replace(
      '— set 3 after 30 s rest\n',
      '— set 3 after 30 s rest\n- Cable Lateral Raise: 10.2x15\n',
    );
    await store.updateSet('alex', '2026-12-12', 'Underhand Lat Pulldown', 0, { load: '82.5', reps: '8' });
    expect(mem.files[PATH]).toContain('- Underhand Lat Pulldown: 82.5x8, 65x10, 65x6');
    expect(mem.files[PATH]).toContain('- Cable Lateral Raise: 10.2x15');
  });

  test('editing a set of an exercise that changed elsewhere is refused, and nothing is written', async () => {
    const { mem, store } = setup();
    await store.readLogs('alex');
    const changed = mem.files[PATH]!.replace('80x9, 65x10', '80x9, 70x8, 65x10');
    mem.files[PATH] = changed;
    const edit = store.updateSet('alex', '2026-12-12', 'Underhand Lat Pulldown', 1, { load: '65', reps: '11' });
    await expect(edit).rejects.toBeInstanceOf(StaleLogError);
    await expect(edit).rejects.toThrow(/changed in 2026-12-12\.md since it was opened, so nothing was saved/);
    expect(mem.files[PATH]).toBe(changed);
    // Retrying from the same out-of-date page is refused again; once the logs are read again it goes through.
    await expect(
      store.updateSet('alex', '2026-12-12', 'Underhand Lat Pulldown', 1, { load: '65', reps: '11' }),
    ).rejects.toBeInstanceOf(StaleLogError);
    await store.readLogs('alex');
    await store.updateSet('alex', '2026-12-12', 'Underhand Lat Pulldown', 1, { load: '72.5', reps: '8' });
    expect(mem.files[PATH]).toContain('80x9, 72.5x8, 65x10, 65x6');
  });

  test('with the set the page showed, an edit is refused when another screen already read the new file', async () => {
    const { mem, store } = setup();
    await store.readLogs('alex'); // the page shows 80x9, 65x10, 65x6
    mem.files[PATH] = mem.files[PATH]!.replace('80x9, 65x10', '80x9, 70x8, 65x10');
    await store.readLogs('alex'); // another screen (Today, a one-off) reads the logs meanwhile
    const shown = { load: '65', reps: '10' }; // set 2 on the page
    await expect(
      store.updateSet('alex', '2026-12-12', 'Underhand Lat Pulldown', 1, { load: '65', reps: '11' }, shown),
    ).rejects.toBeInstanceOf(StaleLogError);
    expect(mem.files[PATH]).toContain('80x9, 70x8, 65x10, 65x6');
    // The page reloads and shows the new set 2: the same edit now goes through.
    await store.updateSet(
      'alex',
      '2026-12-12',
      'Underhand Lat Pulldown',
      1,
      { load: '72.5', reps: '8' },
      { load: '70', reps: '8' },
    );
    expect(mem.files[PATH]).toContain('80x9, 72.5x8, 65x10, 65x6');
  });

  test('adding a set does not mark a change made elsewhere as seen', async () => {
    const { mem, store } = setup();
    await store.readLogs('alex');
    mem.files[PATH] = mem.files[PATH]!.replace('80x9, 65x10', '80x9, 70x8, 65x10');
    await store.appendSet('alex', '2026-12-12', 'Underhand Lat Pulldown', '60', '4');
    await expect(
      store.updateSet('alex', '2026-12-12', 'Underhand Lat Pulldown', 1, { load: '65', reps: '11' }),
    ).rejects.toBeInstanceOf(StaleLogError);
  });

  test('two sets saved at once both land (writes to one file run in turn)', async () => {
    const { mem, store } = setup();
    await Promise.all([
      store.appendSet('alex', '2026-12-12', 'Underhand Lat Pulldown', '60', '4'),
      store.appendSet('alex', '2026-12-12', 'Cable Lateral Raise', '10.2', '15'),
      store.updateSet('alex', '2026-12-12', 'Underhand Lat Pulldown', 0, { load: '80', reps: '10' }),
    ]);
    expect(mem.files[PATH]).toContain(
      '- Underhand Lat Pulldown: 80x10, 65x10, 65x6, 60x4 — set 3 after 30 s rest\n- Cable Lateral Raise: 10.2x15\n',
    );
  });

  test('a failed write does not block the next one', async () => {
    const { mem, store } = setup();
    await expect(store.appendSet('alex', '2026-12-12', 'Leg Press', '20', 'AMRAP')).rejects.toThrow(/not a set/);
    await store.appendSet('alex', '2026-12-12', 'Leg Press', '200', '8');
    expect(mem.files[PATH]).toContain('- Leg Press: 200x8');
  });
});
