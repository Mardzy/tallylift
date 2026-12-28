import type { Activity } from './cardio-line.ts';
// The data model shared by the build side (lib/) and the page (src/).

/** One logged or planned set: "85 x 9+" → { load: "85", reps: "9+" }. */
export interface LogSet {
  /** Weight in kg ("85", "12.5") or bodyweight ("BW", "BW+10"). */
  load: string;
  /** A number, a number with "+" (beat it), or "AMRAP" / "max". */
  reps: string;
}

/** One "- Exercise: sets — note" line. */
export interface ExerciseLine {
  exercise: string;
  sets: LogSet[];
  /** The note after the dash, without it; absent when there is none (lib/notes.ts). */
  note?: string;
}

/** An exercise's notes on one day (#964). */
export interface RowNotes {
  /** "" for none. */
  exercise: string;
  /** By 0-based set number. */
  sets: Record<number, string>;
}

/** Everything the page reads from one log file. */
export interface ParsedLog {
  session: string;
  /** Front-matter `status:` ("planned", "done", ...); null when missing. */
  status: string | null;
  plan: ExerciseLine[];
  actual: ExerciseLine[];
  /** Warm-up sets under `## Warmup` (#971): shown, never counted. Absent when there are none. */
  warmup?: ExerciseLine[];
  /** Activity lines under `## Cardio` (see lib/cardio.ts). Absent on a log built by hand in a test. */
  cardio?: number;
  /** True when `## Cardio` or `## Notes` has any non-blank line, or `## Warmup` has a logged set, as the store counts it (`holdsDay`); absent otherwise. Such a day's plan does not move. */
  held?: true;
  /** True when `## Plan` has text but no exercise line the app can read (a hand-written plan); absent otherwise. */
  freePlan?: true;
  /** The activities under `## Cardio`, in the order written (lib/cardio-line.ts). Absent on a log built by hand in a test. */
  activities?: Activity[];
}

/** Logs of one athlete, keyed by date (YYYY-MM-DD). */
export type Logs = Record<string, ParsedLog>;

/** How an exercise is shown on the page (one entry of exercises.json). */
export interface ExerciseDisplay {
  /** The movement, as said in the gym ("Iso Cable Hammer Curl"). */
  name: string;
  /** Equipment line: machine, attachment or grip; "" for none. */
  kit: string;
  /** "L/R" when each arm is reported separately, otherwise "". */
  side: '' | 'L/R';
  /** Search aliases (optional). */
  aliases?: string[];
  /** Same vocabulary as free-exercise-db: primary muscles, equipment, level, mechanic, category. */
  primaryMuscles?: string[];
  equipment?: string;
  level?: 'beginner' | 'intermediate' | 'expert';
  mechanic?: 'compound' | 'isolation';
  category?: string;
  /** Hidden from pickers; kept so old logs still resolve. */
  archived?: boolean;
  description?: string;
  cues?: string[];
  links?: { title: string; url: string }[];
  /** Created in the app (not part of the bundled list). */
  custom?: boolean;
}

/** exercises.json: display names keyed by the name used in the logs. */
export type ExerciseNames = Record<string, ExerciseDisplay>;

/** Today's goal for one set. */
export interface SetGoal {
  load: string;
  reps: string;
  /** Small grey line under the set, e.g. "30 s rest". */
  note?: string;
}

/** One exercise row on the page. */
export interface SessionRow {
  /** The log name; stable React key. */
  id: string;
  name: string;
  kit: string;
  side: ExerciseDisplay['side'];
  /** Last time's sets, formatted "85 × 8". Empty when never done before. */
  previous: string[];
  /** "21 Nov", or "" when never done before. */
  previousDate: string;
  /** One goal per planned set. */
  goals: SetGoal[];
  /** Sets reported today, formatted "85 × 9"; null until the exercise is reported. */
  did: string[] | null;
  /** Today's logged warm-up sets, formatted like `did`; absent when there are none. */
  warmups?: string[];
  /** The letter of the superset it is planned in with another exercise (#971); absent for none. */
  superset?: string;
  /** Today's notes; absent when there are none. */
  notes?: RowNotes;
  /** Last time's notes; absent when there are none. */
  previousNotes?: RowNotes;
}

/** One session page. */
export interface SessionData {
  date: string;
  title: string;
  longDate: string;
  rows: SessionRow[];
}

/** Which days and reviews can be shown. */
export interface SessionIndex {
  /** Every planned day that built, plus days with sets and no plan (Quick add), oldest first. */
  dates: string[];
  /** The day shown when none is asked for (the newest). */
  initialDate: string | null;
  /** Planned days that failed to build, with the reason. */
  errors: Record<string, string>;
  /** Review ids (file names without .md, e.g. "2026-W50"), oldest first. */
  reviews: string[];
}

// --- Reviews (athletes/<id>/reviews/<id>.md, written by /coach:review) ---

/** One proposed programme change and what the athlete decided. */
export interface Proposal {
  /** Point = load, reps, a swap or a deload. Structural = block, split, methodology. */
  kind: 'point' | 'structural';
  change: string;
  why: string;
  /** "applied 2026-12-08", "declined", "undecided", ...; "undecided" when missing. */
  decision: string;
}

/** Everything the page reads from one review file. */
export interface ParsedReview {
  /** First and last day reviewed (YYYY-MM-DD). */
  from: string;
  to: string;
  /** A dry run: nothing was asked or applied. */
  mock: boolean;
  /** The analysis, one entry per paragraph or bullet. */
  analysis: { text: string; bullet: boolean }[];
  proposals: Proposal[];
  /** The stats report, verbatim. */
  report: string;
}

/** Reviews of one athlete, keyed by id. */
export type Reviews = Record<string, ParsedReview>;

/** Set 1 latest vs first time in the period, by estimated 1RM. "once": only one session. */
export type Trend = 'up' | 'flat' | 'down' | 'once';

/** One exercise on the review page. */
export interface ReviewLift {
  id: string;
  name: string;
  kit: string;
  side: ExerciseDisplay['side'];
  /** The session it was last done in ("Push A"). */
  session: string;
  /** Sessions it was done in during the period. */
  times: number;
  /** Set 1 the first and the latest time, "85 × 8", with the short date. */
  first: { set: string; date: string };
  latest: { set: string; date: string };
  trend: Trend;
}

/** One review page. */
export interface ReviewData {
  id: string;
  title: string;
  /** "10 Nov – 8 Dec 2026" */
  period: string;
  mock: boolean;
  /** Finished sessions per ISO week in the period ("W47"). */
  weeks: { week: string; sessions: number }[];
  /** Every exercise done in the period, grouped by session in split order. */
  lifts: ReviewLift[];
  analysis: ParsedReview['analysis'];
  proposals: Proposal[];
  report: string;
}

/** Everything a built page needs, embedded in the HTML so it works offline. */
export interface EmbeddedData {
  index: SessionIndex;
  sessions: Record<string, SessionData>;
  reviews: Record<string, ReviewData>;
}
