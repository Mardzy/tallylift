// App settings (theme, units, left-handed mode), saved on the device and applied to <html> before the first paint
// (see the inline script in index.html), so there is no flash. Read them from any feature through this store.
import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { legacyJsonStorage } from '../storage/legacyJsonStorage';

export type ThemeSetting = 'system' | 'light' | 'dark';
export interface Settings {
  theme: ThemeSetting;
  /** Mirrors the thumb-reach layout: bottom nav order, stepper order and action-button order. */
  leftHanded: boolean;
  /** Weights and heights on screen; files always hold kg and cm. */
  units: 'metric' | 'imperial';
}

export const SETTINGS_KEY = 'tallylift.settings';
/** Imperial where the device region uses pounds (US, Liberia, Myanmar); metric everywhere else. */
function regionUnits(): 'metric' | 'imperial' {
  const region = (navigator.language || '').split('-')[1]?.toUpperCase();
  return region === 'US' || region === 'LR' || region === 'MM' ? 'imperial' : 'metric';
}

/** Any saved shape (or none) to valid settings; unknown or missing values fall back to the defaults. */
export function toSettings(saved: unknown): Settings {
  const s = (typeof saved === 'object' && saved !== null ? saved : {}) as Partial<Record<keyof Settings, unknown>>;
  return {
    theme: s.theme === 'dark' || s.theme === 'system' ? s.theme : 'light',
    leftHanded: s.leftHanded === true,
    units: s.units === 'imperial' || s.units === 'metric' ? s.units : regionUnits(),
  };
}

export const useSettingsStore = create<Settings>()(
  persist(() => toSettings(null), {
    name: SETTINGS_KEY,
    version: 1,
    storage: legacyJsonStorage<Settings>(),
    // Version 0 is the bare object saved before zustand.
    migrate: saved => toSettings(saved),
    merge: (saved, current) => ({ ...current, ...toSettings(saved) }),
  }),
);

/** The page background in dark mode (Fluent's dark Background1), behind the safe-area padding. */
const DARK_PAGE_BACKGROUND = '#1f1f1f';

function apply({ theme, leftHanded }: Settings): void {
  const root = document.documentElement;
  root.dataset.theme = theme;
  root.dataset.hand = leftHanded ? 'left' : 'right';
  // Same as public/theme-init.js, so a change while the app is open leaves no light strip behind the status bar.
  const dark = theme === 'dark' || (theme === 'system' && matchMedia('(prefers-color-scheme: dark)').matches);
  root.style.colorScheme = dark ? 'dark' : 'light';
  root.style.background = dark ? DARK_PAGE_BACKGROUND : '';
}
apply(useSettingsStore.getState());
useSettingsStore.subscribe(apply);

export function setSettings(patch: Partial<Settings>): void {
  useSettingsStore.setState(patch);
}

export function useSettings(): Settings {
  return useSettingsStore();
}
