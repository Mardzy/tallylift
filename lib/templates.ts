// Sample splits, the same definitions the setup wizard suggests from. All text is original.
// Starting weights are moderate placeholders in kg (0 = bodyweight), meant to be adjusted.
import { NEW_PROGRAM, parseProgram, setRotation, setSession, setSplitInfo } from "./program.ts";
import type { ExerciseNames } from "./types.ts";

export type Goal = "strength" | "muscle" | "general";
export type Experience = "beginner" | "intermediate" | "advanced";
export type SplitType = "full-body" | "upper-lower" | "ppl" | "body-part" | "custom";
export interface Answers {
  goal: Goal; days: number; minutes: number; experience: Experience;
  /** The split type the user chose; when missing, the suggestion for their days and experience. */
  type?: SplitType;
  /** Exercises per session; when missing, from the session length. */
  count?: number;
}

interface TSlot { ex: string; sets: number; reps: [number, number]; kg: number; main?: boolean }
interface TSession { name: string; description: string; slots: TSlot[] }
export interface Template { id: string; type: Exclude<SplitType, "custom">; name: string; description: string; days: number[]; sessions: TSession[]; rotation: string[] }

const s = (ex: string, sets: number, lo: number, hi: number, kg: number, main = false): TSlot => ({ ex, sets, reps: [lo, hi], kg, main });

export const TEMPLATES: Template[] = [
  {
    id: "full-body-2", type: "full-body", name: "Full body, 2 days", days: [2],
    description: "Two whole-body sessions a week with a day or more between them. A light way to build a habit.",
    rotation: ["Full body A", "Full body B"],
    sessions: [
      { name: "Full body A", description: "Squat, press and pull.", slots: [s("Barbell Back Squat", 3, 5, 8, 40, true), s("Barbell Bench Press", 3, 5, 8, 35, true), s("Underhand Lat Pulldown", 3, 8, 12, 40), s("Dumbbell Lateral Raise", 2, 10, 15, 5), s("Cable Crunch", 2, 10, 15, 20)] },
      { name: "Full body B", description: "Hinge, press and row.", slots: [s("Romanian Deadlift", 3, 6, 10, 45, true), s("Overhead Press", 3, 5, 8, 25, true), s("Single-Arm Cable Row", 3, 8, 12, 25), s("Leg Press", 2, 10, 15, 70), s("Dumbbell Curl", 2, 10, 15, 8)] },
    ],
  },
  {
    id: "full-body-3", type: "full-body", name: "Full body, 3 days", days: [3],
    description: "Three whole-body sessions on alternate days. Every muscle is trained three times a week, a good fit for new lifters.",
    rotation: ["Full body A", "Full body B", "Full body C"],
    sessions: [
      { name: "Full body A", description: "Squat focus with a horizontal press and pull.", slots: [s("Barbell Back Squat", 3, 5, 8, 40, true), s("Barbell Bench Press", 3, 5, 8, 35, true), s("Barbell Row", 3, 6, 10, 35), s("Dumbbell Lateral Raise", 2, 10, 15, 5), s("Cable Crunch", 2, 10, 15, 20)] },
      { name: "Full body B", description: "Hinge focus with a vertical press and pull.", slots: [s("Romanian Deadlift", 3, 6, 10, 45, true), s("Overhead Press", 3, 5, 8, 25, true), s("Underhand Lat Pulldown", 3, 8, 12, 40), s("Walking Lunge", 2, 10, 12, 10), s("Dumbbell Curl", 2, 10, 15, 8)] },
      { name: "Full body C", description: "Machine and dumbbell work with lighter loads.", slots: [s("Leg Press", 3, 8, 12, 70, true), s("Incline Dumbbell Press", 3, 8, 12, 14, true), s("Single-Arm Cable Row", 3, 8, 12, 25), s("Seated Leg Curl", 2, 10, 15, 30), s("V-Bar Pressdown", 2, 10, 15, 20)] },
    ],
  },
  {
    id: "upper-lower-4", type: "upper-lower", name: "Upper / lower, 4 days", days: [4],
    description: "Two upper-body and two lower-body sessions a week. Each muscle gets hit twice with enough rest between.",
    rotation: ["Upper A", "Lower A", "Upper B", "Lower B"],
    sessions: [
      { name: "Upper A", description: "Heavier presses and rows.", slots: [s("Barbell Bench Press", 3, 5, 8, 40, true), s("Barbell Row", 3, 6, 10, 35, true), s("Dumbbell Shoulder Press", 3, 8, 12, 12), s("Underhand Lat Pulldown", 3, 8, 12, 40), s("Cable Curl", 2, 10, 15, 18), s("V-Bar Pressdown", 2, 10, 15, 20)] },
      { name: "Lower A", description: "Squat focus.", slots: [s("Barbell Back Squat", 3, 5, 8, 45, true), s("Romanian Deadlift", 3, 8, 10, 45), s("Leg Extension", 2, 10, 15, 30), s("Seated Leg Curl", 2, 10, 15, 30), s("Standing Calf Raise", 3, 10, 15, 40)] },
      { name: "Upper B", description: "Lighter, higher-rep presses and pulls.", slots: [s("Incline Dumbbell Press", 3, 8, 12, 14, true), s("Pull-Up", 3, 6, 10, 0, true), s("Overhead Press", 3, 6, 10, 25), s("Single-Arm Cable Row", 3, 8, 12, 25), s("Cable Lateral Raise", 2, 12, 15, 5), s("Hammer Curl", 2, 10, 15, 8)] },
      { name: "Lower B", description: "Hinge and single-leg focus.", slots: [s("Deadlift", 3, 4, 6, 60, true), s("Walking Lunge", 3, 10, 12, 10), s("Hip Thrust", 3, 8, 12, 50), s("Seated Calf Raise", 3, 10, 15, 30), s("Cable Crunch", 2, 10, 15, 20)] },
    ],
  },
  {
    id: "ppl", type: "ppl", name: "Push / pull / legs", days: [3, 6],
    description: "Pushing, pulling and leg sessions in turn. Run it once a week on 3 days, or twice through on 6 days.",
    rotation: ["Push", "Pull", "Legs"],
    sessions: [
      { name: "Push", description: "Chest, shoulders and triceps.", slots: [s("Barbell Bench Press", 3, 5, 8, 40, true), s("Overhead Press", 3, 6, 10, 25, true), s("Incline Dumbbell Press", 3, 8, 12, 14), s("Cable Lateral Raise", 3, 12, 15, 5), s("V-Bar Pressdown", 3, 10, 15, 20), s("Katana Overhead Triceps Extension", 2, 10, 15, 15), s("High-to-Low Cable Fly", 2, 12, 15, 10), s("Dumbbell Shoulder Press", 2, 8, 12, 12)] },
      { name: "Pull", description: "Back and biceps.", slots: [s("Pull-Up", 3, 6, 10, 0, true), s("Barbell Row", 3, 6, 10, 35, true), s("Single-Arm Cable Row", 3, 8, 12, 25), s("Cable Rear Delt Fly", 3, 12, 15, 8), s("Dumbbell Curl", 3, 8, 12, 10), s("Hammer Curl", 2, 10, 15, 8), s("Iso-Lateral Cable Pull", 3, 8, 12, 25), s("Underhand Lat Pulldown", 2, 8, 12, 40)] },
      { name: "Legs", description: "Quads, hamstrings, glutes and calves.", slots: [s("Barbell Back Squat", 3, 5, 8, 45, true), s("Romanian Deadlift", 3, 8, 10, 45), s("Leg Press", 3, 10, 12, 80), s("Seated Leg Curl", 3, 10, 15, 30), s("Standing Calf Raise", 3, 10, 15, 40), s("Leg Extension", 2, 10, 15, 30), s("Hip Thrust", 3, 8, 12, 50)] },
    ],
  },
  {
    id: "body-part-5", type: "body-part", name: "Body-part split, 5 days", days: [5],
    description: "One main muscle group a day: chest, back, shoulders, arms and legs. Lots of work per muscle, once a week.",
    rotation: ["Chest day", "Back day", "Shoulder day", "Arm day", "Leg day"],
    sessions: [
      { name: "Chest day", description: "All chest, with a little triceps.", slots: [s("Barbell Bench Press", 4, 5, 8, 40, true), s("Incline Dumbbell Press", 3, 8, 12, 14), s("Technogym Chest Fly", 3, 10, 15, 25), s("High-to-Low Cable Fly", 3, 12, 15, 10), s("Push-Up", 2, 10, 20, 0)] },
      { name: "Back day", description: "Pulls, rows and a little lower back.", slots: [s("Pull-Up", 4, 6, 10, 0, true), s("Barbell Row", 3, 6, 10, 35), s("Wide Horseshoe-Bar Cable Row", 3, 8, 12, 35), s("Underhand Lat Pulldown", 3, 8, 12, 40), s("Deadlift", 2, 4, 6, 60)] },
      { name: "Shoulder day", description: "Presses and raises for all three heads.", slots: [s("Overhead Press", 4, 5, 8, 25, true), s("Dumbbell Shoulder Press", 3, 8, 12, 12), s("Dumbbell Lateral Raise", 4, 12, 15, 5), s("Cable Rear Delt Fly", 3, 12, 15, 8)] },
      { name: "Arm day", description: "Biceps and triceps in pairs.", slots: [s("Dumbbell Curl", 3, 8, 12, 10), s("V-Bar Pressdown", 3, 8, 12, 20), s("Hammer Curl", 3, 10, 12, 8), s("Katana Overhead Triceps Extension", 3, 10, 15, 15), s("Cable Curl", 2, 12, 15, 15)] },
      { name: "Leg day", description: "Quads, hamstrings, glutes and calves.", slots: [s("Barbell Back Squat", 4, 5, 8, 45, true), s("Romanian Deadlift", 3, 8, 10, 45), s("Leg Press", 3, 10, 12, 80), s("Leg Extension", 3, 10, 15, 30), s("Seated Leg Curl", 3, 10, 15, 30), s("Standing Calf Raise", 4, 10, 15, 40)] },
    ],
  },
];

/** The placeholder starting weight (kg) a template uses for an exercise; 0 is bodyweight, null is unknown. */
export function defaultKg(exercise: string): number | null {
  for (const t of TEMPLATES) for (const sess of t.sessions) for (const k of sess.slots) if (k.ex === exercise) return k.kg;
  return null;
}

// ---------- Wizard logic ----------

export const SPLIT_TYPES: { id: SplitType; name: string; hint: string }[] = [
  { id: "full-body", name: "Full body", hint: "Every session trains the whole body. 2 to 4 days a week." },
  { id: "upper-lower", name: "Upper / lower", hint: "Alternate upper and lower body days. 3 to 6 days a week." },
  { id: "ppl", name: "Push / pull / legs", hint: "Push, pull and leg days, repeated to fit 3 to 6 days a week." },
  { id: "body-part", name: "Body-part split", hint: "One main muscle group per day. 4 to 6 days a week." },
  { id: "custom", name: "Custom", hint: "Name your own sessions and pick every exercise." },
];

/** The template for a split type and days per week (full body is 2 days or 3 days). */
export function templateFor(type: Exclude<SplitType, "custom">, days: number): Template {
  const id = type === "full-body" ? (days <= 2 ? "full-body-2" : "full-body-3") : type === "upper-lower" ? "upper-lower-4" : type === "ppl" ? "ppl" : "body-part-5";
  return TEMPLATES.find((t) => t.id === id)!;
}

/**
 * The order sessions come round: the template's cycle, repeated to fill a week of `days` when that is a whole
 * number of trips round it. Otherwise the cycle itself, which simply rolls on from week to week: repeating it
 * into a 4-day list (Push, Pull, Legs, Push) would put the same session on two days in a row when it wraps.
 */
export function rotationFor(cycle: string[], days: number): string[] {
  return days > cycle.length && days % cycle.length === 0 ? Array.from({ length: days }, (_, i) => cycle[i % cycle.length]!) : cycle;
}

/** Exercises per session suggested by the session length. */
export const defaultCount = (minutes: number): number => MAX_EXERCISES(minutes);

export function suggestTemplate(a: Pick<Answers, "days" | "experience">): Template {
  const pick = (id: string) => TEMPLATES.find((t) => t.id === id)!;
  if (a.days <= 2) return pick("full-body-2");
  if (a.days === 3) return pick(a.experience === "beginner" ? "full-body-3" : "ppl");
  if (a.days === 4) return pick("upper-lower-4");
  if (a.days === 5) return pick("body-part-5");
  return pick("ppl");
}

export interface PlanSlot { exercise: string; sets: number; reps: [number, number]; kg: number }
export interface PlanSession { name: string; description: string; slots: PlanSlot[] }
export interface Plan { name: string; description: string; rotation: string[]; sessions: PlanSession[]; days: number }

const SCALE: Record<Experience, number> = { beginner: 0.7, intermediate: 1, advanced: 1.3 };
const MAX_EXERCISES = (minutes: number) => (minutes <= 30 ? 4 : minutes <= 45 ? 5 : minutes <= 60 ? 6 : 7);
const roundKg = (kg: number) => (kg <= 0 ? 0 : Math.max(2.5, Math.round(kg / 2.5) * 2.5));

export function buildPlan(t: Template, a: Answers): Plan {
  const max = Math.max(1, a.count ?? MAX_EXERCISES(a.minutes));
  const sessions = t.sessions.map((sess) => ({
    name: sess.name,
    description: sess.description,
    slots: sess.slots.slice(0, max).map((k): PlanSlot => {
      const reps: [number, number] = a.goal === "strength" && k.main ? [3, 5] : a.goal === "general" ? [8, 12] : k.reps;
      return { exercise: k.ex, sets: k.sets, reps, kg: roundKg(k.kg * SCALE[a.experience] * (a.goal === "strength" && k.main ? 1.1 : 1)) };
    }),
  }));
  return { name: t.name, description: t.description, rotation: rotationFor(t.rotation, a.days), sessions, days: a.days };
}

/** A blank split with the user's own session names. */
export function customPlan(names: string[], days: number): Plan {
  const sessions = names.map((name) => ({ name, description: "", slots: [] as PlanSlot[] }));
  return { name: "My split", description: "", rotation: rotationFor(names, days), sessions, days };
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

/** Direct sets per muscle group in a week, from how often each session comes round. */
export function weeklySets(plan: Plan, names: ExerciseNames): Record<string, number> {
  // Sessions come round in the rotation; scale one trip round it to a week of `days`.
  const trips = plan.rotation.length ? plan.days / plan.rotation.length : 1;
  const perSession = (name: string) => (plan.rotation.length ? plan.rotation.filter((r) => r.toLowerCase() === name.toLowerCase()).length * trips : 1);
  const out: Record<string, number> = Object.fromEntries(GROUPS.map(([g]) => [g, 0]));
  for (const sess of plan.sessions) {
    for (const k of sess.slots) {
      const m = names[k.exercise]?.primaryMuscles?.[0];
      const g = GROUPS.find(([, ms]) => m && ms.includes(m))?.[0];
      if (g) out[g] = (out[g] ?? 0) + k.sets * perSession(sess.name);
    }
  }
  for (const g of Object.keys(out)) out[g] = Math.round(out[g]! * 10) / 10;
  return out;
}

export function coverageNotes(sets: Record<string, number>): string[] {
  const notes: string[] = [];
  for (const [g, n] of Object.entries(sets)) {
    if (n === 0) notes.push(`No direct ${g} work`);
    else if (g !== "abdominals" && n < 6) notes.push(`Light ${g} volume (${n} sets a week)`);
    else if (n > 22) notes.push(`High ${g} volume (${n} sets a week)`);
  }
  return notes;
}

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
