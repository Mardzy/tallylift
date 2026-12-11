// The split wizard autosaves here, so it can be left at any step and picked up again.
import { useEffect, useState } from "react";
import type { Answers, Plan, SplitType } from "../lib/templates";

export interface Draft {
  step: number;
  a: Answers;
  type: SplitType;
  typeTouched: boolean;
  count: number;
  countTouched: boolean;
  customNames: string[];
  plan: Plan | null;
  /** The choices the plan was built from; the plan (and the edits on it) is kept while they stay the same. */
  planKey: string;
}

const KEY = "tallylift.draft";
const EVENT = "tallylift-draft";

export function loadDraft(): Draft | null {
  try {
    const d = JSON.parse(localStorage.getItem(KEY) ?? "null") as Draft | null;
    return d && typeof d.step === "number" && d.a ? d : null;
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
/** Whether a draft is waiting, and which step it is on (0-based). */
export function useDraftStep(): number | null {
  const [, tick] = useState(0);
  useEffect(() => {
    const f = () => tick((n) => n + 1);
    window.addEventListener(EVENT, f);
    return () => window.removeEventListener(EVENT, f);
  }, []);
  return loadDraft()?.step ?? null;
}
