import { exampleFor, STARTER, validatePlan } from '../../../../lib/templates';
import { stepsFor, withPlan, type Draft } from '../../../shared/onboarding';
import { builderStrings as strings } from './strings';

/** The draft one step on (`1`) or back (`-1`); the sessions are built when the edit step opens. */
export function move(d: Draft, by: 1 | -1): Draft {
  const steps = stepsFor(d.from);
  const step = steps[steps.indexOf(d.step) + by];
  if (!step) return d;
  return { ...(step === 'edit' ? withPlan(d) : d), step };
}

/** Picking how you want to train is the whole first step, so it moves straight on. */
export function choose(d: Draft, from: NonNullable<Draft['from']>): Draft {
  const step = stepsFor(from)[1]!;
  const next = { ...d, from };
  return { ...(step === 'edit' ? withPlan(next) : next), step };
}

/** The session names with `count` entries: names kept, new ones numbered. */
export function resizeNames(names: string[], count: number): string[] {
  return Array.from({ length: count }, (_, i) => names[i] ?? `Session ${i + 1}`);
}

export function renameAt(names: string[], index: number, value: string): string[] {
  return names.map((name, i) => (i === index ? value : name));
}

/** The indexes of sessions whose name an earlier one already has, ignoring case; a blank name counts as its "Session n". */
export function repeatedNames(names: string[]): number[] {
  const seen = new Set<string>();
  const repeated: number[] = [];
  names.forEach((name, i) => {
    const key = (name.trim() || `Session ${i + 1}`).toLowerCase();
    if (seen.has(key)) repeated.push(i);
    seen.add(key);
  });
  return repeated;
}

/** The indexes of sessions whose name has a character the plan file cannot hold: | # → or a line break (the check of `validatePlan`). */
export function invalidNames(names: string[]): number[] {
  return names.flatMap((name, i) => (/[|#\n→]/.test(name.trim()) ? [i] : []));
}

/** Next waits for a choice, for names that differ and hold no forbidden character on the sessions step, and on the edit step for a plan without problems. */
export function canGoNext(d: Draft): boolean {
  if (d.from === null) return false;
  if (
    d.step === 'sessions' &&
    d.from === 'own' &&
    (repeatedNames(d.customNames).length > 0 || invalidNames(d.customNames).length > 0)
  )
    return false;
  return d.step !== 'edit' || !d.plan || validatePlan(d.plan).length === 0;
}

/** The choices on the first step: your own, full body, and the example picked on Popular splits when there is one. */
export function startOptions(from: Draft['from']): { value: string; label: string }[] {
  const options = [
    { value: 'own', label: strings.own },
    { value: STARTER, label: strings.notSure },
  ];
  if (from !== null && from !== 'own' && from !== STARTER) {
    options.push({ value: from, label: strings.selected({ name: exampleFor(from).name }) });
  }
  return options;
}
