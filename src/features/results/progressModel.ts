import { formatDate } from '../../../lib/dates';
import type { DatedSet, ExerciseRecord } from '../../../lib/progress';
import { fromKg, showLoad, weightUnit, type Units } from '../../../lib/units';
import { strings } from './strings';

/** "100 kg × 3"; a bodyweight load stays "BW+10 × 8". */
export function setText({ load, reps }: DatedSet, units: Units): string {
  const shown = showLoad(load, units);
  const weight = load.startsWith('BW') ? shown : strings.weight({ load: shown, unit: weightUnit(units) });
  return `${weight} × ${reps}`;
}

/** A record's second line: the heaviest set, then the estimated 1RM when it says more than the set itself. */
export function recordLine({ heaviest, bodyweight, oneRepMax }: ExerciseRecord, units: Units): string {
  const best = { set: setText(heaviest, units), date: formatDate(heaviest.date) };
  if (bodyweight) return strings.mostReps(best);
  const line = strings.heaviest(best);
  if (!oneRepMax || parseInt(oneRepMax.set.reps, 10) === 1) return line;
  const weight = strings.weight({ load: String(fromKg(oneRepMax.kg, units)), unit: weightUnit(units) });
  const from = setText(oneRepMax.set, units);
  // From the heaviest set itself, naming it again says nothing.
  const same = from === best.set;
  return `${line} · ${same ? strings.oneRepMaxOnly({ weight }) : strings.oneRepMax({ weight, from })}`;
}
