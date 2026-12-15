// Popular splits as editable examples, and the logic behind "Build my split". The app never recommends one:
// someone who doesn't know how to train yet can start on full body, everyone else brings their own. All text is original.
// Starting weights are moderate placeholders in kg (0 = bodyweight), meant to be adjusted.
import { NEW_PROGRAM, parseProgram, setRotation, setSession, setSplitInfo } from "./program.ts";
import type { ExerciseNames } from "./types.ts";

export type ExampleId = "full-body-3" | "upper-lower-4" | "ppl" | "body-part-5";

interface TSlot { ex: string; sets: number; reps: [number, number]; kg: number }
interface TSession { name: string; description: string; slots: TSlot[] }
export interface Template {
  id: ExampleId;
  name: string;
  description: string;
  /** For the guide to popular splits: a one-line summary, a simple way some people start, where some go next, and the Advanced notes. Options, never advice. */
  guide: { short: string; start: string; next: string; frequency: string; suits: string; consider: string };
  sessions: TSession[];
  rotation: string[];
}

const s = (ex: string, sets: number, lo: number, hi: number, kg: number): TSlot => ({ ex, sets, reps: [lo, hi], kg });

export const TEMPLATES: Template[] = [
  {
    id: "full-body-3", name: "Full body",
    description: "Three whole-body sessions with 18 different exercises, almost all on machines. Each session works legs, chest, back, shoulders and abs.",
    guide: {
      short: "The whole body each session",
      start: "Some people start with one workout of 6 to 10 exercises, 1 to 2 sets each, covering the whole body.",
      next: "Later, some move to 2 or 3 different full body workouts of 6 or 7 contrasting exercises, 2 sets each.",
      frequency: "Legs, chest, back, shoulders and abs every session, arms and calves in turn",
      suits: "Anyone starting out or coming back, and anyone whose schedule is unpredictable. Missing a session costs little, because the next one covers everything again.",
      consider: "Each muscle gets only a few sets per session. Once you want more than that, sessions get long.",
    },
    rotation: ["Full body A", "Full body B", "Full body C"],
    sessions: [
      { name: "Full body A", description: "Leg press, chest press and pulldown, with side delts, biceps and abs.", slots: [s("Leg Press", 3, 8, 12, 40), s("Machine Chest Press", 3, 8, 12, 15), s("Underhand Lat Pulldown", 3, 8, 12, 25), s("Machine Lateral Raise", 3, 10, 15, 10), s("Machine Biceps Curl", 3, 10, 15, 10), s("Machine Crunch", 3, 10, 15, 15)] },
      { name: "Full body B", description: "Hamstrings, incline press and row, with shoulders, triceps and abs.", slots: [s("Seated Leg Curl", 3, 10, 15, 20), s("Incline Hammer Strength Press", 3, 8, 12, 5), s("Machine Row", 3, 8, 12, 20), s("Machine Shoulder Press", 3, 8, 12, 10), s("Machine Triceps Extension", 3, 10, 15, 10), s("Dead Bug", 3, 8, 12, 0)] },
      { name: "Full body C", description: "Quads, chest fly and a second pulldown, with rear delts, calves and abs.", slots: [s("Leg Extension", 3, 10, 15, 20), s("Technogym Chest Fly", 3, 10, 15, 15), s("Lat Pulldown", 3, 8, 12, 25), s("Machine Rear Delt Fly", 3, 10, 15, 10), s("Standing Calf Raise", 3, 10, 15, 20), s("Leg Raise", 3, 10, 15, 0)] },
    ],
  },
  {
    id: "upper-lower-4", name: "Upper / lower",
    description: "Two upper-body and two lower-body sessions in turn.",
    guide: {
      short: "Upper or lower body in each session",
      start: "Some people do one upper-body workout and one lower-body workout, 5 to 7 exercises each, 2 sets per exercise.",
      next: "Later, some add a second, different upper and lower workout, so each muscle gets a wider mix of exercises.",
      frequency: "Twice every time round the four sessions",
      suits: "People getting stronger on full body who want more work per muscle without longer sessions.",
      consider: "Upper days can feel busy, with chest, back, shoulders and arms all in one session.",
    },
    rotation: ["Upper A", "Lower A", "Upper B", "Lower B"],
    sessions: [
      { name: "Upper A", description: "Heavier presses and rows.", slots: [s("Barbell Bench Press", 3, 5, 8, 40), s("Barbell Row", 3, 6, 10, 35), s("Dumbbell Shoulder Press", 3, 8, 12, 12), s("Underhand Lat Pulldown", 3, 8, 12, 40), s("Cable Curl", 2, 10, 15, 18), s("V-Bar Pressdown", 2, 10, 15, 20)] },
      { name: "Lower A", description: "Squat focus.", slots: [s("Barbell Back Squat", 3, 5, 8, 45), s("Romanian Deadlift", 3, 8, 10, 45), s("Leg Extension", 2, 10, 15, 30), s("Seated Leg Curl", 2, 10, 15, 30), s("Standing Calf Raise", 3, 10, 15, 40)] },
      { name: "Upper B", description: "Lighter, higher-rep presses and pulls.", slots: [s("Incline Dumbbell Press", 3, 8, 12, 14), s("Pull-Up", 3, 6, 10, 0), s("Overhead Press", 3, 6, 10, 25), s("Single-Arm Cable Row", 3, 8, 12, 25), s("Cable Lateral Raise", 2, 12, 15, 5), s("Hammer Curl", 2, 10, 15, 8)] },
      { name: "Lower B", description: "Hinge and single-leg focus.", slots: [s("Deadlift", 3, 4, 6, 60), s("Walking Lunge", 3, 10, 12, 10), s("Hip Thrust", 3, 8, 12, 50), s("Seated Calf Raise", 3, 10, 15, 30), s("Cable Crunch", 2, 10, 15, 20)] },
    ],
  },
  {
    id: "ppl", name: "Push / pull / legs",
    description: "Pushing, pulling and leg sessions in turn.",
    guide: {
      short: "Push, pull or legs in each session",
      start: "Some people do a push workout (chest, shoulders, triceps), a pull workout (back, biceps) and a legs workout, 5 or 6 exercises each, 2 sets per exercise.",
      next: "Later, some go round twice with different exercises each time, for six workouts.",
      frequency: "Once every time round the three sessions",
      suits: "People who like to train often and want each session to have one theme.",
      consider: "Each muscle waits for two other sessions before its next one, so it suits people who train often.",
    },
    rotation: ["Push", "Pull", "Legs"],
    sessions: [
      { name: "Push", description: "Chest, shoulders and triceps.", slots: [s("Barbell Bench Press", 3, 5, 8, 40), s("Overhead Press", 3, 6, 10, 25), s("Incline Dumbbell Press", 3, 8, 12, 14), s("Cable Lateral Raise", 3, 12, 15, 5), s("V-Bar Pressdown", 3, 10, 15, 20), s("Katana Overhead Triceps Extension", 2, 10, 15, 15), s("High-to-Low Cable Fly", 2, 12, 15, 10), s("Dumbbell Shoulder Press", 2, 8, 12, 12)] },
      { name: "Pull", description: "Back and biceps.", slots: [s("Pull-Up", 3, 6, 10, 0), s("Barbell Row", 3, 6, 10, 35), s("Single-Arm Cable Row", 3, 8, 12, 25), s("Cable Rear Delt Fly", 3, 12, 15, 8), s("Dumbbell Curl", 3, 8, 12, 10), s("Hammer Curl", 2, 10, 15, 8), s("Iso-Lateral Cable Pull", 3, 8, 12, 25), s("Underhand Lat Pulldown", 2, 8, 12, 40)] },
      { name: "Legs", description: "Quads, hamstrings, glutes and calves.", slots: [s("Barbell Back Squat", 3, 5, 8, 45), s("Romanian Deadlift", 3, 8, 10, 45), s("Leg Press", 3, 10, 12, 80), s("Seated Leg Curl", 3, 10, 15, 30), s("Standing Calf Raise", 3, 10, 15, 40), s("Leg Extension", 2, 10, 15, 30), s("Hip Thrust", 3, 8, 12, 50)] },
    ],
  },
  {
    id: "body-part-5", name: "Body-part split (bro split)",
    description: "One main muscle group a session: chest, back, shoulders, arms and legs.",
    guide: {
      short: "One muscle group per session",
      start: "Some people give each muscle group its own workout (chest, back, shoulders, arms, legs), with several exercises and 2 to 3 sets for that muscle.",
      next: "Later, some add exercises or sets for the muscles they most want to develop.",
      frequency: "Once every time round the five sessions",
      suits: "People who enjoy long sessions on one muscle, or want to experiment after training for a while.",
      consider: "Miss a session and that muscle waits a whole extra round.",
    },
    rotation: ["Chest day", "Back day", "Shoulder day", "Arm day", "Leg day"],
    sessions: [
      { name: "Chest day", description: "All chest, with a little triceps.", slots: [s("Barbell Bench Press", 4, 5, 8, 40), s("Incline Dumbbell Press", 3, 8, 12, 14), s("Technogym Chest Fly", 3, 10, 15, 25), s("High-to-Low Cable Fly", 3, 12, 15, 10), s("Push-Up", 2, 10, 20, 0)] },
      { name: "Back day", description: "Pulls, rows and a little lower back.", slots: [s("Pull-Up", 4, 6, 10, 0), s("Barbell Row", 3, 6, 10, 35), s("Wide Horseshoe-Bar Cable Row", 3, 8, 12, 35), s("Underhand Lat Pulldown", 3, 8, 12, 40), s("Deadlift", 2, 4, 6, 60)] },
      { name: "Shoulder day", description: "Presses and raises for all three heads.", slots: [s("Overhead Press", 4, 5, 8, 25), s("Dumbbell Shoulder Press", 3, 8, 12, 12), s("Dumbbell Lateral Raise", 4, 12, 15, 5), s("Cable Rear Delt Fly", 3, 12, 15, 8)] },
      { name: "Arm day", description: "Biceps and triceps in pairs.", slots: [s("Dumbbell Curl", 3, 8, 12, 10), s("V-Bar Pressdown", 3, 8, 12, 20), s("Hammer Curl", 3, 10, 12, 8), s("Katana Overhead Triceps Extension", 3, 10, 15, 15), s("Cable Curl", 2, 12, 15, 15)] },
      { name: "Leg day", description: "Quads, hamstrings, glutes and calves.", slots: [s("Barbell Back Squat", 4, 5, 8, 45), s("Romanian Deadlift", 3, 8, 10, 45), s("Leg Press", 3, 10, 12, 80), s("Leg Extension", 3, 10, 15, 30), s("Seated Leg Curl", 3, 10, 15, 30), s("Standing Calf Raise", 4, 10, 15, 40)] },
    ],
  },
];

/** The placeholder starting weight (kg) a template uses for an exercise; 0 is bodyweight, null is unknown. */
export function defaultKg(exercise: string): number | null {
  for (const t of TEMPLATES) for (const sess of t.sessions) for (const k of sess.slots) if (k.ex === exercise) return k.kg;
  return null;
}

// ---------- Wizard logic ----------

export const exampleFor = (id: ExampleId): Template => TEMPLATES.find((t) => t.id === id)!;

/**
 * What someone who doesn't know how to train yet starts on. Machines only, plus ab work on the floor: no free weights
 * or free-standing cables until they are comfortable with their strength.
 */
export const STARTER: ExampleId = "full-body-3";

/** Exercises an example starts with per session; the rest of its list is offered by the + button. */
const EXAMPLE_COUNT = 6;

export interface PlanSlot { exercise: string; sets: number; reps: [number, number]; kg: number }
export interface PlanSession { name: string; description: string; slots: PlanSlot[] }
export interface Plan { name: string; description: string; rotation: string[]; sessions: PlanSession[] }

/** An example split as a plan to edit. */
export function examplePlan(t: Template): Plan {
  const sessions = t.sessions.map((sess) => ({
    name: sess.name,
    description: sess.description,
    slots: sess.slots.slice(0, EXAMPLE_COUNT).map((k): PlanSlot => ({ exercise: k.ex, sets: k.sets, reps: k.reps, kg: k.kg })),
  }));
  return { name: t.name, description: t.description, rotation: [...t.rotation], sessions };
}

/** A blank split with the user's own session names, coming round in the order given. */
export function customPlan(names: string[]): Plan {
  return { name: "My split", description: "", rotation: [...names], sessions: names.map((name) => ({ name, description: "", slots: [] as PlanSlot[] })) };
}

/** Exercises a template could still add to a session: its own slots beyond the ones already there. */
export function templatePool(t: Template | null, sessionName: string): string[] {
  return t?.sessions.find((x) => x.name === sessionName)?.slots.map((k) => k.ex) ?? [];
}

export const parseReps = (text: string): [number, number] | null => {
  const m = text.trim().match(/^(\d{1,2})(?:\s*[-–]\s*(\d{1,2}))?$/);
  if (!m) return null;
  const lo = Number(m[1]);
  const hi = Number(m[2] ?? m[1]);
  return lo >= 1 && hi >= lo && hi <= 50 ? [lo, hi] : null;
};
export const formatReps = (r: [number, number]): string => (r[0] === r[1] ? String(r[0]) : `${r[0]}-${r[1]}`);

/** Things to fix before the plan can be written. */
export function validatePlan(plan: Plan): string[] {
  const out: string[] = [];
  const seen = new Set<string>();
  for (const sess of plan.sessions) {
    const name = sess.name.trim();
    if (!name) out.push("Every session needs a name");
    else if (/[|#\n→]/.test(name)) out.push(`"${name}": a name can't contain | # → or line breaks`);
    else if (seen.has(name.toLowerCase())) out.push(`Two sessions are called "${name}"`);
    seen.add(name.toLowerCase());
    if (!sess.slots.length) out.push(`${name || "A session"} has no exercises yet`);
    for (const k of sess.slots) {
      if (!k.exercise.trim()) out.push(`${name || "A session"}: every slot needs an exercise`);
      if (!Number.isInteger(k.sets) || k.sets < 1 || k.sets > 10) out.push(`${name}: sets must be 1 to 10`);
    }
  }
  if (!plan.rotation.length) out.push("The rotation is empty: add at least one session to it");
  const names = new Set(plan.sessions.map((x) => x.name.trim().toLowerCase()));
  if (plan.rotation.some((r) => !names.has(r.trim().toLowerCase()))) out.push("The rotation names a session that does not exist");
  return [...new Set(out)];
}

const GROUPS: [string, string[]][] = [
  ["chest", ["chest"]], ["back", ["lats", "middle back", "lower back", "traps"]], ["shoulders", ["shoulders"]], ["biceps", ["biceps"]], ["triceps", ["triceps"]],
  ["quadriceps", ["quadriceps"]], ["hamstrings", ["hamstrings"]], ["glutes", ["glutes"]], ["calves", ["calves"]], ["abdominals", ["abdominals"]],
];

/** Direct sets per muscle group in one trip round the rotation. */
export function roundSets(plan: Plan, names: ExerciseNames): Record<string, number> {
  const times = (name: string) => plan.rotation.filter((r) => r.toLowerCase() === name.toLowerCase()).length;
  const out: Record<string, number> = Object.fromEntries(GROUPS.map(([g]) => [g, 0]));
  for (const sess of plan.sessions) {
    for (const k of sess.slots) {
      const m = names[k.exercise]?.primaryMuscles?.[0];
      const g = GROUPS.find(([, ms]) => m && ms.includes(m))?.[0];
      if (g) out[g] = (out[g] ?? 0) + k.sets * times(sess.name);
    }
  }
  return out;
}

/** Muscle groups the split has no direct work for. A note, never a judgement: plenty of people leave some out on purpose. */
export const coverageNotes = (sets: Record<string, number>): string[] => Object.entries(sets).filter(([, n]) => n === 0).map(([g]) => `No direct ${g} work`);

// ---------- Files ----------

const dash = (lo: number, hi: number, sep: string) => (lo === hi ? String(lo) : `${lo}${sep}${hi}`);

export function planToProgram(plan: Plan): string {
  let md = setSplitInfo(NEW_PROGRAM, plan.name, plan.description);
  for (const sess of plan.sessions)
    md = setSession(md, null, { name: sess.name, description: sess.description, extra: "", sections: [{ name: "", slots: sess.slots.map((k) => ({ exercise: k.exercise, sets: `${k.sets} x ${dash(k.reps[0], k.reps[1], "–")}`, rpe: "", notes: "" })) }] });
  return setRotation(md, plan.rotation);
}

/** Put the plan into an existing program.md: the sessions, rotation, name and description are replaced; progression and deload notes stay. */
export function applyPlanToProgram(markdown: string | null, plan: Plan): string {
  let md = markdown && markdown.trim() ? markdown : NEW_PROGRAM;
  for (const old of parseProgram(md).sessions) md = setSession(md, old.name, null);
  md = setSplitInfo(md, plan.name, plan.description);
  for (const sess of plan.sessions)
    md = setSession(md, null, { name: sess.name, description: sess.description, extra: "", sections: [{ name: "", slots: sess.slots.map((k) => ({ exercise: k.exercise, sets: `${k.sets} x ${dash(k.reps[0], k.reps[1], "–")}`, rpe: "", notes: "" })) }] });
  return setRotation(md, plan.rotation);
}

/** Today's planned log for the first session, with the placeholder weights. */
export function planToLog(plan: Plan, date: string): string {
  const sess = plan.sessions.find((x) => x.name.toLowerCase() === plan.rotation[0]?.toLowerCase()) ?? plan.sessions[0]!;
  const lines = sess.slots.map((k) => `- ${k.exercise}: ${Array.from({ length: k.sets }, () => `${k.kg > 0 ? k.kg : "BW"} x ${dash(k.reps[0], k.reps[1], "-")}`).join(", ")}`);
  return `---\ndate: ${date}\nsession: ${sess.name}\nstatus: planned\n---\n\n## Plan\n${lines.join("\n")}\n`;
}
