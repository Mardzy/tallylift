// The split builder autosaves here, so it can be left at any step and picked up again.
import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { legacyJsonStorage } from './shared/storage/legacyJsonStorage';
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

export const DRAFT_KEY = 'tallylift.draft';

/** A saved draft that can be continued, or null. Drafts from the old question wizard numbered their steps. */
export function toDraft(saved: unknown): Draft | null {
  const d = saved as Draft | null;
  return d && typeof d === 'object' && stepsFor(d.from).includes(d.step) && Array.isArray(d.customNames) ? d : null;
}

export const useDraftStore = create<{ draft: Draft | null }>()(
  persist(() => ({ draft: null as Draft | null }), {
    name: DRAFT_KEY,
    version: 1,
    storage: legacyJsonStorage<{ draft: Draft | null }>(),
    // Version 0 is the bare draft saved before zustand.
    migrate: saved => ({ draft: toDraft(saved) }),
    merge: (saved, current) => ({ ...current, draft: toDraft((saved as { draft?: unknown } | null)?.draft) }),
  }),
);

export function loadDraft(): Draft | null {
  return useDraftStore.getState().draft;
}
export function saveDraft(d: Draft): void {
  useDraftStore.setState({ draft: d });
}
export function clearDraft(): void {
  useDraftStore.setState({ draft: null });
  void useDraftStore.persist.clearStorage();
}
/** Whether a draft is waiting, and which step it is on. */
export function useDraftStep(): { n: number; of: number } | null {
  const d = useDraftStore(s => s.draft);
  return d && stepNumber(d);
}
