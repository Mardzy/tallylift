// node scripts/gen-exercise-catalog.ts <free-exercise-db dist/exercises.json>: write exercises.catalog.json.
// Source: https://github.com/yuhonas/free-exercise-db (Unlicense, public domain). Keeps name, primary muscles,
// equipment, level, mechanic and category only: no images and no instruction text, so the bundle stays small.
// Every exercise is kept under its own name; exercises.json is layered on top at run time.
import { readFileSync, writeFileSync } from 'node:fs';
import { format, resolveConfig } from 'prettier';
import type { ExerciseDisplay, ExerciseNames } from '../lib/types.ts';

interface Source {
  name: string;
  primaryMuscles: string[];
  equipment: string | null;
  level: NonNullable<ExerciseDisplay['level']>;
  mechanic: ExerciseDisplay['mechanic'] | null;
  category: string;
}

const [, , input] = process.argv;
if (!input) throw new Error('usage: node scripts/gen-exercise-catalog.ts <free-exercise-db exercises.json>');
const source = JSON.parse(readFileSync(input, 'utf8')) as Source[];
const out: ExerciseNames = {};
for (const s of [...source].sort((a, b) => a.name.localeCompare(b.name))) {
  out[s.name] = {
    name: s.name,
    kit: '',
    side: '',
    primaryMuscles: s.primaryMuscles,
    ...(s.equipment ? { equipment: s.equipment } : {}),
    level: s.level,
    ...(s.mechanic ? { mechanic: s.mechanic } : {}),
    category: s.category,
  };
}
const file = 'exercises.catalog.json';
const options = { ...(await resolveConfig(file)), filepath: file };
writeFileSync(file, await format(JSON.stringify(out), options));
console.log(`${source.length} in the source, ${Object.keys(out).length} written`);
