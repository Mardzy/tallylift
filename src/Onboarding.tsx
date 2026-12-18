// After the wizard: a one-line hint on Today until the first set is logged, then a dismissible, optional
// card offering profile details. Neither ever blocks anything.
import { useEffect, useState } from "react";
import { Button } from "@fluentui/react-components";
import { create } from "zustand";
import { persist } from "zustand/middleware";
import { parseProfile } from "../lib/profile";
import type { WritableStore } from "../lib/store/fs-store";
import { clearDraft, useDraftStep } from "./draft";
import ConfirmDialog from "./ConfirmDialog";
import { useCards } from "./Page";
import { legacyJsonStorage } from "./shared/storage/legacyJsonStorage";

export interface OnboardingState {
  /** "wizard" or "empty", set by the first-run flow. Never set for sample data. */
  firstRun: string | null;
  firstSetDone: boolean;
  profileCardOff: boolean;
}
export const ONBOARDING_KEY = "tallylift.onboarding";
/** Before zustand each flag had its own key; they are read once, then removed. */
const OLD = { firstRun: "tallylift.firstRun", firstSetDone: "tallylift.firstSetDone", profileCardOff: "tallylift.profileCardOff" };

export function toOnboarding(saved: unknown): OnboardingState {
  const s = (typeof saved === "object" && saved !== null ? saved : {}) as Record<string, unknown>;
  return {
    firstRun: typeof s.firstRun === "string" ? s.firstRun : null,
    firstSetDone: s.firstSetDone === true || s.firstSetDone === "1",
    profileCardOff: s.profileCardOff === true || s.profileCardOff === "1",
  };
}
function readOld(): Record<string, string | null> | undefined {
  const old = Object.fromEntries(Object.entries(OLD).map(([k, key]) => [k, localStorage.getItem(key)]));
  return Object.values(old).some((v) => v !== null) ? old : undefined;
}
const removeOld = () => Object.values(OLD).forEach((key) => localStorage.removeItem(key));

export const useOnboardingStore = create<OnboardingState>()(
  persist(() => toOnboarding(null), {
    name: ONBOARDING_KEY,
    version: 1,
    storage: legacyJsonStorage<OnboardingState>({ readOld, afterWrite: removeOld }),
    // Version 0 is the three separate keys saved before zustand.
    migrate: (saved) => toOnboarding(saved),
    merge: (saved, current) => ({ ...current, ...toOnboarding(saved) }),
  }),
);

/** Set by the first-run flow ("wizard" or "empty"); null for sample data. */
export function setFirstRun(kind: string | null): void {
  useOnboardingStore.setState({ firstRun: kind });
}

/** Call after every saved set. */
export function markSetLogged(): void {
  const { firstRun, firstSetDone } = useOnboardingStore.getState();
  if (firstRun && !firstSetDone) useOnboardingStore.setState({ firstSetDone: true });
}

export function FirstHint() {
  const f = useOnboardingStore();
  if (f.firstRun !== "wizard" || f.firstSetDone) return null;
  return (
    <p role="note" aria-label="First session hint" style={{ margin: "0 0 12px", padding: "10px 14px", borderLeft: "4px solid var(--colorBrandBackground, #d7262d)", background: "var(--colorNeutralBackground1, #fff)" }}>
      Your first session is ready. The starting weights are placeholders: change them as you log.
    </p>
  );
}

export function ProfileCard({ store, revision }: { store: WritableStore; revision: number }) {
  const c = useCards();
  const f = useOnboardingStore();
  const [empty, setEmpty] = useState(false);
  useEffect(() => {
    let on = true;
    void (async () => {
      const p = parseProfile(await store.readProfileMd(await store.defaultAthlete()));
      if (on) setEmpty(!p.birthDate && !p.age && !p.heightCm && !p.weights.length);
    })().catch(() => undefined);
    return () => { on = false; };
  }, [store, revision]);
  if (!f.firstRun || !f.firstSetDone || f.profileCardOff || !empty) return null;
  return (
    <section className={c.card} aria-label="About you" style={{ margin: "0 0 12px" }}>
      <strong>Tell us a little about you</strong>
      <p style={{ margin: "4px 0 10px" }}>Optional. A date of birth, height and bodyweight help track progress. Skip it and nothing changes.</p>
      <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
        <Button as="a" href="#/profile/edit" appearance="primary" size="large" style={{ minHeight: 48 }}>Add details</Button>
        <Button as="a" href="#/profile/weight/new" size="large" style={{ minHeight: 48 }}>Add bodyweight</Button>
        <Button size="large" style={{ minHeight: 48 }} onClick={() => useOnboardingStore.setState({ profileCardOff: true })}>Not now</Button>
      </div>
    </section>
  );
}

/** Shown on Today and Splits while a split is half set up: pick it up where it was left, or throw it away. */
export function DraftCard() {
  const c = useCards();
  const step = useDraftStep();
  const [confirm, setConfirm] = useState(false);
  if (step === null) return null;
  return (
    <section className={c.card} aria-label="Unfinished split" style={{ margin: "0 0 12px" }}>
      <strong>Continue setting up your split</strong>
      <p style={{ margin: "4px 0 10px" }}>You stopped at step {step.n} of {step.of}. Everything you chose is saved.</p>
      <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
        <Button as="a" href="#/build" appearance="primary" size="large" style={{ minHeight: 48 }}>Continue</Button>
        <Button size="large" style={{ minHeight: 48 }} onClick={() => setConfirm(true)}>Discard draft</Button>
      </div>
      {confirm && <ConfirmDialog title="Discard this draft?" text="The split you were building is thrown away. Your data is not changed." confirm="Discard" danger onCancel={() => setConfirm(false)} onConfirm={() => (setConfirm(false), clearDraft())} />}
    </section>
  );
}
