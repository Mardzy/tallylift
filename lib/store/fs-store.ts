// The markdown-files store, over any file system (Node, Tauri, memory).
//
//   <root>/.coach.json                    default athlete
//   <root>/athletes/<id>/log/<date>.md     one log per day
//   <root>/athletes/<id>/reviews/<id>.md   reviews (optional)
//   <root>/exercises.md                    exercise aliases (optional)
//
// Same layout as the coach plugin's data folder, so a folder works in both. The store only talks
// to `DataFs`, so a cloud folder or GitHub store can be added later without touching the app.
import { addSetToLog, updateSetInLog, type SetChange } from "../log-set.ts";
import { applyAliases, parseAliases, parseLog } from "../parse-log.ts";
import { parseReview } from "../parse-review.ts";
import type { ExerciseNames, Logs, Reviews } from "../types.ts";
import type { TrainingStore } from "./types.ts";

/** Paths are relative to the data folder and use "/". */
export interface DataFs {
  readText(path: string): Promise<string>;
  writeText(path: string, text: string): Promise<void>;
  /** File names in a folder; [] when the folder does not exist. */
  list(dir: string): Promise<string[]>;
  exists(path: string): Promise<boolean>;
  /** Create a folder and its parents. */
  mkdirp(dir: string): Promise<void>;
}

export interface WritableStore extends TrainingStore {
  /** Append one set to a day's `## Actual`, creating the day's log if needed. Returns the new file text. */
  appendSet(athlete: string, date: string, exercise: string, load: string, reps: string): Promise<string>;
  /** Change (or, with `change` null, delete) the Nth logged set of an exercise. Returns the new file text. */
  updateSet(athlete: string, date: string, exercise: string, index: number, change: SetChange | null): Promise<string>;
}

const DATE = /^\d{4}-\d{2}-\d{2}$/;

export function createFsStore(fs: DataFs, exercises: ExerciseNames): WritableStore {
  const logDir = (athlete: string) => `athletes/${athlete}/log`;
  return {
    async defaultAthlete() {
      const config = JSON.parse(await fs.readText(".coach.json")) as { default_athlete?: string };
      if (!config.default_athlete) throw new Error(".coach.json has no default_athlete");
      return config.default_athlete;
    },

    async readLogs(athlete) {
      const dir = logDir(athlete);
      if (!(await fs.exists(dir))) throw new Error(`no log folder for athlete "${athlete}" (looked in ${dir})`);
      const aliases = (await fs.exists("exercises.md")) ? parseAliases(await fs.readText("exercises.md")) : new Map<string, string>();
      const logs: Logs = {};
      for (const file of (await fs.list(dir)).sort()) {
        const date = file.replace(/\.md$/, "");
        if (DATE.test(date) && file.endsWith(".md")) logs[date] = applyAliases(parseLog(await fs.readText(`${dir}/${file}`)), aliases);
      }
      return logs;
    },

    async readReviews(athlete) {
      const dir = `athletes/${athlete}/reviews`;
      const reviews: Reviews = {};
      for (const file of (await fs.list(dir)).sort()) {
        if (file.endsWith(".md")) reviews[file.slice(0, -3)] = parseReview(await fs.readText(`${dir}/${file}`));
      }
      return reviews;
    },

    async readExerciseNames() {
      return exercises;
    },

    async appendSet(athlete, date, exercise, load, reps) {
      if (!DATE.test(date)) throw new Error(`bad date "${date}"`);
      const path = `${logDir(athlete)}/${date}.md`;
      const before = (await fs.exists(path)) ? await fs.readText(path) : null;
      const after = addSetToLog(before, { date, exercise, load, reps });
      await fs.mkdirp(logDir(athlete));
      await fs.writeText(path, after);
      return after;
    },

    async updateSet(athlete, date, exercise, index, change) {
      if (!DATE.test(date)) throw new Error(`bad date "${date}"`);
      const path = `${logDir(athlete)}/${date}.md`;
      const after = updateSetInLog(await fs.readText(path), exercise, index, change);
      await fs.writeText(path, after);
      return after;
    },
  };
}
