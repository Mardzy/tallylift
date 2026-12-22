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

/** Next waits for a choice, and on the edit step for a plan without problems. */
export function canGoNext(d: Draft): boolean {
  if (d.from === null) return false;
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
