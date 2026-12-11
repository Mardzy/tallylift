// App settings (theme, left-handed mode), saved on the device and applied to <html> before the first paint
// (see the inline script in index.html), so there is no flash.
import { useSyncExternalStore } from "react";

export type ThemeSetting = "system" | "light" | "dark";
export interface Settings {
  theme: ThemeSetting;
  /** Mirrors the thumb-reach layout: bottom nav order, stepper order and action-button order. */
  leftHanded: boolean;
  /** Weights and heights on screen; files always hold kg and cm. */
  units: "metric" | "imperial";
}

const KEY = "tallylift.settings";
/** Imperial where the device region uses pounds (US, Liberia, Myanmar); metric everywhere else. */
function regionUnits(): "metric" | "imperial" {
  const region = (navigator.language || "").split("-")[1]?.toUpperCase();
  return region === "US" || region === "LR" || region === "MM" ? "imperial" : "metric";
}
const DEFAULTS: Settings = { theme: "light", leftHanded: false, units: regionUnits() };

function load(): Settings {
  try {
    const s = JSON.parse(localStorage.getItem(KEY) ?? "{}") as Partial<Settings>;
    return { theme: s.theme === "dark" || s.theme === "system" ? s.theme : "light", leftHanded: s.leftHanded === true, units: s.units === "imperial" || s.units === "metric" ? s.units : regionUnits() };
  } catch {
    return DEFAULTS;
  }
}

let current = load();
const listeners = new Set<() => void>();

function apply(): void {
  const root = document.documentElement;
  root.dataset["theme"] = current.theme;
  root.dataset["hand"] = current.leftHanded ? "left" : "right";
}
apply();

export function setSettings(patch: Partial<Settings>): void {
  current = { ...current, ...patch };
  localStorage.setItem(KEY, JSON.stringify(current));
  apply();
  listeners.forEach((l) => l());
}

export function useSettings(): Settings {
  return useSyncExternalStore(
    (cb) => (listeners.add(cb), () => void listeners.delete(cb)),
    () => current,
  );
}
