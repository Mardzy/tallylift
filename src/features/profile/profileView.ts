import { formatDate, formatDateInput } from '../../../lib/dates';
import { MEASURES, ageOf, type Profile } from '../../../lib/profile';
import { formatHeight, fromCm, fromKg, heightUnit, weightUnit, type Units } from '../../../lib/units';
import { strings } from './strings';

export interface EntryRow {
  /** The entry's date as stored (yyyy-mm-dd): the link and the delete use it. */
  date: string;
  /** The date as people read it, such as "Dec. 1 '26". */
  dateLabel: string;
  /** Bodyweight: "80 kg". Measurements: the filled measures. */
  value: string;
}

export interface ProfileView {
  birthDate: string | null;
  age: number | null;
  height: string | null;
  goals: string[];
  weights: EntryRow[];
  measurements: EntryRow[];
}

/** What the Profile screen shows, from the saved profile and the Units setting (files always hold kg and cm). */
export function buildProfileView(profile: Profile, units: Units): ProfileView {
  return {
    birthDate: profile.birthDate ? formatDateInput(profile.birthDate) : null,
    age: ageOf(profile),
    height: profile.heightCm ? formatHeight(profile.heightCm, units) : null,
    goals: profile.goals,
    weights: profile.weights.map(w => ({
      date: w.date,
      dateLabel: formatDate(w.date),
      value: `${fromKg(w.kg, units)} ${weightUnit(units)}`,
    })),
    measurements: profile.measurements.map(m => ({
      date: m.date,
      dateLabel: formatDate(m.date),
      value: MEASURES.filter(({ key }) => m[key] !== undefined)
        .map(({ key, label }) =>
          strings.measurements.item({ label, value: fromCm(m[key]!, units), unit: heightUnit(units) }),
        )
        .join(strings.measurements.separator),
    })),
  };
}
