// Metric or imperial for display and typing. Files always hold kg (and cm); only the screen converts.
export type Units = "metric" | "imperial";
export const KG_PER_LB = 0.45359237;
export const CM_PER_IN = 2.54;
const trim = (n: number, digits: number) => String(Number(n.toFixed(digits)));

export const weightUnit = (u: Units) => (u === "metric" ? "kg" : "lb");
export const heightUnit = (u: Units) => (u === "metric" ? "cm" : "in");
export const loadStep = (u: Units) => (u === "metric" ? 2.5 : 5);
export const toKg = (v: number, u: Units) => Math.round((u === "metric" ? v : v * KG_PER_LB) * 10) / 10;
export const fromKg = (kg: number, u: Units) => Math.round((u === "metric" ? kg : kg / KG_PER_LB) * 10) / 10;
export const toCm = (v: number, u: Units) => Math.round((u === "metric" ? v : v * CM_PER_IN) * 10) / 10;
export const fromCm = (cm: number, u: Units) => Math.round((u === "metric" ? cm : cm / CM_PER_IN) * 10) / 10;

const NUM = /\d+(?:\.\d+)?/;
/** A logged load ("62.5", "BW+10") for the screen. Other text is left alone. */
export const showLoad = (load: string, u: Units): string => (u === "metric" ? load : load.replace(NUM, (n) => trim(Number(n) / KG_PER_LB, 1)));
/** A load typed in the chosen units, as it is written to the log (kg, at most 2 decimals so lb round-trips). */
export const storeLoad = (load: string, u: Units): string => (u === "metric" ? load : load.replace(NUM, (n) => trim(Number(n) * KG_PER_LB, 2)));
/** "62.5 × 8" -> its load part converted for the screen. */
export const showSet = (set: string, u: Units): string => (u === "metric" ? set : set.replace(/^([^×]*)/, (l) => showLoad(l, u)));
