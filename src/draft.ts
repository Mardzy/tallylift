// The split builder autosaves here, so it can be left at any step and picked up again.
import { useEffect, useState } from 'react';
import { STARTER, customPlan, exampleFor, examplePlan, type ExampleId, type Plan } from '../lib/templates';

export type StepId = 'start' | 'sessions' | 'edit' | 'check';
export interface Draft {
  step: StepId;
  /** Building your own, or the example it was copied from; null until chosen. */
  from: 'own' | ExampleId | null;
  customNames: string[];
  plan: Plan | null;
  /** The choices the plan was built from; the plan (and the edits on it) is kept while they stay the same. */
  planKey: string;
}

/** The steps for a choice: only your own split asks for session names, an example already has them. */
export const stepsFor = (from: Draft['from']): StepId[] =>
  from === 'own' || from === null ? ['start', 'sessions', 'edit', 'check'] : ['start', 'edit', 'check'];
export const stepNumber = (d: Draft): { n: number; of: number } => {
  const steps = stepsFor(d.from);
  return { n: Math.max(0, steps.indexOf(d.step)) + 1, of: steps.length };
};
export const freshDraft = (): Draft => ({
  step: 'start',
  from: null,
  customNames: ['Session 1', 'Session 2', 'Session 3'],
  plan: null,
  planKey: '',
});

const keyOf = (d: Draft): string => JSON.stringify(d.from === 'own' ? [d.from, d.customNames] : [d.from]);
/** Build the sessions from the choices; earlier edits are kept while the choices have not changed. */
export function withPlan(d: Draft): Draft {
  const key = keyOf(d);
  if (d.plan && d.planKey === key) return d;
  const plan =
    d.from === 'own'
      ? customPlan(d.customNames.map((n, i) => n.trim() || `Session ${i + 1}`))
      : examplePlan(exampleFor(d.from ?? STARTER));
  return { ...d, plan, planKey: key };
}
/** A draft that is a copy of an example, ready to edit. */
export const exampleDraft = (id: ExampleId): Draft => withPlan({ ...freshDraft(), from: id, step: 'edit' });

const KEY = 'tallylift.draft';
const EVENT = 'tallylift-draft';

export function loadDraft(): Draft | null {
  try {
    const d = JSON.parse(localStorage.getItem(KEY) ?? 'null') as Draft | null;
    // Drafts from the old question wizard numbered their steps; they can't be continued here.
    return d && stepsFor(d.from).includes(d.step) && Array.isArray(d.customNames) ? d : null;
  } catch {
    return null;
  }
}
export function saveDraft(d: Draft): void {
  localStorage.setItem(KEY, JSON.stringify(d));
  window.dispatchEvent(new Event(EVENT));
}
export function clearDraft(): void {
  localStorage.removeItem(KEY);
  window.dispatchEvent(new Event(EVENT));
}
/** Whether a draft is waiting, and which step it is on. */
export function useDraftStep(): { n: number; of: number } | null {
  const [, tick] = useState(0);
  useEffect(() => {
    const f = () => tick(n => n + 1);
    window.addEventListener(EVENT, f);
    return () => window.removeEventListener(EVENT, f);
  }, []);
  const d = loadDraft();
  return d && stepNumber(d);
}
