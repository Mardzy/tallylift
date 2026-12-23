// Round trips: with nothing changed, every file the app can touch comes back byte for byte.
import { describe, expect, test } from 'vitest';
import { addSetToLog, updateSetInLog } from '../lib/log-set.ts';
import { parseLog } from '../lib/parse-log.ts';
import { parseProfile, setProfile } from '../lib/profile.ts';
import { parseProgram, setMetaLine, setRotation, setSession, setSplitInfo } from '../lib/program.ts';
import { upsertExerciseRow } from '../lib/exercise-edit.ts';
import type { ExerciseDisplay } from '../lib/types.ts';
import { FIXTURES, SAMPLE, readTree, storeOver } from './store-helpers.ts';

const folders = { 'sample-data': readTree(SAMPLE), 'coach fixtures': readTree(FIXTURES) };

/** The exercise as the app would save it from a coach exercises.md row. */
function fromRow(line: string): [string, ExerciseDisplay] {
  const [name = '', aliases = '', equipment = '', muscles = ''] = line
    .split('|')
    .slice(1, -1)
    .map(c => c.trim());
  const list = (s: string) =>
    s
      .split(';')
      .map(x => x.trim())
      .filter(Boolean);
  return [name, { name, kit: '', side: '', aliases: list(aliases), equipment, primaryMuscles: list(muscles) }];
}

for (const [label, files] of Object.entries(folders)) {
  describe(`${label}: nothing changed, nothing rewritten`, () => {
    const logs = Object.keys(files).filter(p => /\/log\/\d{4}-\d{2}-\d{2}\.md$/.test(p));
    test('has the files the test is about', () => {
      expect(logs.length).toBeGreaterThan(0);
      expect(Object.keys(files).some(p => p.endsWith('/program.md'))).toBe(true);
    });

    for (const path of logs) {
      const md = files[path]!;
      test(`${path}: saving each logged set unchanged`, () => {
        for (const line of parseLog(md).actual) {
          const sets = parseLog(md)
            .actual.filter(a => a.exercise === line.exercise)
            .flatMap(a => a.sets);
          sets.forEach((s, i) =>
            expect(updateSetInLog(md, line.exercise, i, s), `${line.exercise} set ${i + 1}`).toBe(md),
          );
        }
      });
      if (parseLog(md).status === 'done') {
        test(`${path}: adding a set and deleting it again`, () => {
          for (const line of parseLog(md).actual) {
            const n = parseLog(md)
              .actual.filter(a => a.exercise === line.exercise)
              .flatMap(a => a.sets).length;
            const added = addSetToLog(md, { date: '2026-12-14', exercise: line.exercise, load: '20', reps: '8' });
            expect(updateSetInLog(added, line.exercise, n, null), line.exercise).toBe(md);
          }
        });
      }
    }

    for (const path of Object.keys(files).filter(p => p.endsWith('/program.md'))) {
      const md = files[path]!;
      test(`${path}: every app edit with the same values`, () => {
        const p = parseProgram(md);
        expect(p.sessions.length).toBeGreaterThan(0);
        for (const s of p.sessions) expect(setSession(md, s.name, s), s.name).toBe(md);
        expect(setRotation(md, p.rotation)).toBe(md);
        expect(setSplitInfo(md, p.title, p.description)).toBe(md);
        expect(setMetaLine(md, 'status', null)).toBe(md);
      });
    }

    for (const path of Object.keys(files).filter(p => p.endsWith('/profile.md'))) {
      test(`${path}: saving the profile unchanged`, () => {
        const md = files[path]!;
        expect(setProfile(md, parseProfile(md))).toBe(md);
      });
    }

    if (files['exercises.md']) {
      test('exercises.md: saving every row unchanged', () => {
        const md = files['exercises.md']!;
        for (const line of md.split('\n').filter(l => l.startsWith('| ') && !l.startsWith('| Exercise'))) {
          const [id, e] = fromRow(line);
          expect(upsertExerciseRow(md, id, e), id).toBe(md);
        }
      });
    }

    test('through the store: every unchanged save leaves every file as it was', async () => {
      const { fs, store } = storeOver(files);
      const athlete = await store.defaultAthlete();
      const allLogs = await store.readLogs(athlete);
      for (const [date, log] of Object.entries(allLogs)) {
        const seen = new Map<string, number>();
        for (const line of log.actual) {
          for (const s of line.sets) {
            const i = seen.get(line.exercise) ?? 0;
            seen.set(line.exercise, i + 1);
            await store.updateSet(athlete, date, line.exercise, i, s).catch((e: Error) => {
              // An alias line ("squats") is read as its canonical name but written under the name in the file.
              if (!/no set/.test(e.message)) throw e;
            });
          }
        }
      }
      await store.updateProgram(athlete, md => {
        const p = parseProgram(md);
        return p.sessions.reduce((t, s) => setSession(t, s.name, s), setRotation(md, p.rotation));
      });
      if (await store.readProfileMd(athlete))
        await store.updateProfile(athlete, md => setProfile(md, parseProfile(md)));
      expect(fs.files).toEqual(files);
    });
  });
}
