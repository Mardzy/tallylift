// The app's own profile fields live in one marked block of `athletes/<id>/profile.md`.
// Everything outside the block (the coach's interview notes, injuries, gym) is never touched.
// Values are stored metric (cm, kg); the UI converts to the chosen units.

export type Units = "metric" | "imperial";
export interface WeightEntry { date: string; kg: number }
export interface Profile {
  age: number | null;
  heightCm: number | null;
  units: Units;
  goals: string[];
  weights: WeightEntry[]; // newest first
}

export const EMPTY_PROFILE: Profile = { age: null, heightCm: null, units: "metric", goals: [], weights: [] };

const START = "<!-- tallylift:profile -->";
const END = "<!-- /tallylift:profile -->";
const BLOCK = new RegExp(`${START}[\\s\\S]*?${END}\\n?`);
const DATE = /^\d{4}-\d{2}-\d{2}$/;

export const KG_PER_LB = 0.45359237;
export const CM_PER_IN = 2.54;
const round1 = (n: number) => Math.round(n * 10) / 10;
export const toKg = (v: number, u: Units) => round1(u === "metric" ? v : v * KG_PER_LB);
export const fromKg = (kg: number, u: Units) => round1(u === "metric" ? kg : kg / KG_PER_LB);
export const toCm = (v: number, u: Units) => round1(u === "metric" ? v : v * CM_PER_IN);
export const fromCm = (cm: number, u: Units) => round1(u === "metric" ? cm : cm / CM_PER_IN);

export function parseProfile(markdown: string | null): Profile {
  const m = markdown?.match(BLOCK);
  if (!m) return { ...EMPTY_PROFILE };
  const p: Profile = { ...EMPTY_PROFILE, goals: [], weights: [] };
  let part = "";
  for (const line of m[0].split("\n")) {
    if (/^###\s+Goals/i.test(line)) part = "goals";
    else if (/^###\s+Bodyweight/i.test(line)) part = "weights";
    else if (part === "goals") {
      const g = line.match(/^-\s+(.+)/);
      if (g) p.goals.push(g[1]!.trim());
    } else if (part === "weights") {
      const w = line.match(/^\|\s*(\d{4}-\d{2}-\d{2})\s*\|\s*([\d.]+)\s*\|/);
      if (w) p.weights.push({ date: w[1]!, kg: Number(w[2]) });
    } else {
      const f = line.match(/^-\s+(age|height_cm|units):\s*(.*)$/);
      if (f?.[2]) {
        if (f[1] === "age") p.age = Number(f[2]);
        else if (f[1] === "height_cm") p.heightCm = Number(f[2]);
        else p.units = f[2].trim() === "imperial" ? "imperial" : "metric";
      }
    }
  }
  p.weights.sort((a, b) => b.date.localeCompare(a.date));
  return p;
}

export function serializeProfile(p: Profile): string {
  const out = [START, "## App fields", ""];
  if (p.age !== null) out.push(`- age: ${p.age}`);
  if (p.heightCm !== null) out.push(`- height_cm: ${p.heightCm}`);
  out.push(`- units: ${p.units}`, "", "### Goals", "", ...p.goals.map((g) => `- ${g}`), "", "### Bodyweight", "", "| Date | Weight kg |", "| --- | --- |");
  for (const w of [...p.weights].sort((a, b) => b.date.localeCompare(a.date))) out.push(`| ${w.date} | ${w.kg} |`);
  out.push("", END);
  return out.join("\n") + "\n";
}

/** Replace the app block (or append it) and leave every other byte alone. */
export function setProfile(markdown: string | null, p: Profile): string {
  const block = serializeProfile(p);
  const md = markdown ?? "";
  if (BLOCK.test(md)) return md.replace(BLOCK, () => block);
  return md ? md.replace(/\n*$/, "\n\n") + block : block;
}

export function validateProfileFields(f: { age: string; height: string; goals: string }, units: Units): { errors: Record<string, string>; value?: { age: number | null; heightCm: number | null; goals: string[] } } {
  const errors: Record<string, string> = {};
  let age: number | null = null;
  let heightCm: number | null = null;
  if (f.age.trim()) {
    age = Number(f.age);
    if (!Number.isInteger(age) || age < 10 || age > 120) errors.age = "Age must be a whole number from 10 to 120";
  }
  if (f.height.trim()) {
    const h = Number(f.height);
    heightCm = toCm(h, units);
    if (!Number.isFinite(h) || heightCm < 90 || heightCm > 250) errors.height = `Height must be ${units === "metric" ? "90 to 250 cm" : "35 to 98 in"}`;
  }
  const goals = f.goals.split("\n").map((g) => g.trim()).filter(Boolean);
  if (goals.some((g) => g.length > 200)) errors.goals = "Each goal must be under 200 characters";
  return Object.keys(errors).length ? { errors } : { errors, value: { age, heightCm, goals } };
}

export function validateWeight(date: string, value: string, units: Units, existingDates: string[]): { error: string | null; kg?: number } {
  if (!DATE.test(date) || Number.isNaN(Date.parse(date))) return { error: "Choose a date" };
  const v = Number(value);
  const kg = toKg(v, units);
  if (!value.trim() || !Number.isFinite(v) || kg < 20 || kg > 400) return { error: `Weight must be ${units === "metric" ? "20 to 400 kg" : "45 to 880 lb"}` };
  if (existingDates.includes(date)) return { error: "There is already an entry for that date. Edit it instead." };
  return { error: null, kg };
}
