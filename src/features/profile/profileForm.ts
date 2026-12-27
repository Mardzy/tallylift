import { parseDateInput, formatDateInput, todayIso, ageOn } from '../../../lib/dates';
import type { Profile } from '../../../lib/profile';
import { formatHeight, fromCm, parseImperialHeight, toCm, type Units } from '../../../lib/units';

/** What the Edit profile form holds: the text as typed. */
export interface ProfileFormValues {
  birthDate: string;
  height: string;
  goals: string;
}

/** The form's starting text from the saved profile: yyyy-mm-dd, cm or feet and inches, one goal per line. */
export function valuesFromProfile(profile: Profile, units: Units): ProfileFormValues {
  return {
    birthDate: profile.birthDate ? formatDateInput(profile.birthDate) : '',
    height: profile.heightCm
      ? units === 'metric'
        ? String(fromCm(profile.heightCm, units))
        : formatHeight(profile.heightCm, units)
      : '',
    goals: profile.goals.join('\n'),
  };
}

/** The height typed, as a number in the unit the range is checked in (cm or inches), or null when it is blank or unreadable. */
export function heightNumber(text: string, units: Units): string {
  return units === 'metric' ? text : parseImperialHeight(text);
}

/**
 * What goes into profile.md: a valid form's text as the file holds it (ISO date, cm, trimmed goals). A height still
 * showing what `old` showed keeps the stored cm, so saving it in feet and inches does not round it (#917).
 */
export function profileFieldsFrom(values: ProfileFormValues, units: Units, old?: Profile) {
  const height = heightNumber(values.height, units).trim().replace(',', '.');
  // Compared as numbers, so the same height retyped another way (5 10.9 for 5'10.9") counts as unchanged.
  const shown = old?.heightCm ? heightNumber(valuesFromProfile(old, units).height, units) : null;
  const kept = shown !== null && Number(height) === Number(shown.replace(',', '.')) ? old!.heightCm : null;
  return {
    birthDate: values.birthDate.trim() ? parseDateInput(values.birthDate) : null,
    heightCm: kept ?? (height ? toCm(Number(height), units) : null),
    goals: values.goals
      .split('\n')
      .map(g => g.trim())
      .filter(Boolean),
  };
}

const MAX_AGE = 110;

/** The age for a typed date of birth, or null while it isn't a real date or gives an impossible age. */
export function ageFromText(birthDate: string, today: string = todayIso()): number | null {
  const iso = parseDateInput(birthDate);
  if (!iso) return null;
  const age = ageOn(iso, today);
  return age >= 0 && age <= MAX_AGE ? age : null;
}
