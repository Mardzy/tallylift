// After the wizard: a one-line hint on Today until the first set is logged, then a dismissible, optional
// card offering profile details. Neither ever blocks anything.
import { useEffect, useState } from "react";
import { Button } from "@fluentui/react-components";
import { parseProfile } from "../lib/profile";
import type { WritableStore } from "../lib/store/fs-store";
import { clearDraft, useDraftStep } from "./draft";
import ConfirmDialog from "./ConfirmDialog";
import { useCards } from "./Page";

/** "wizard" or "empty", set by the first-run flow. Never set for sample data. */
export const FIRST = "tallylift.firstRun";
const FIRST_SET = "tallylift.firstSetDone";
const CARD_OFF = "tallylift.profileCardOff";
const EVENT = "tallylift-onboarding";

const get = (k: string) => localStorage.getItem(k);
function useFlags() {
  const [, tick] = useState(0);
  useEffect(() => {
    const f = () => tick((n) => n + 1);
    window.addEventListener(EVENT, f);
    return () => window.removeEventListener(EVENT, f);
  }, []);
  return { kind: get(FIRST), firstSetDone: get(FIRST_SET) === "1", cardOff: get(CARD_OFF) === "1" };
}
const set = (k: string, v: string) => (localStorage.setItem(k, v), window.dispatchEvent(new Event(EVENT)));

/** Call after every saved set. */
export function markSetLogged(): void {
  if (get(FIRST) && get(FIRST_SET) !== "1") set(FIRST_SET, "1");
}

export function FirstHint() {
  const f = useFlags();
  if (f.kind !== "wizard" || f.firstSetDone) return null;
  return (
    <p role="note" aria-label="First session hint" style={{ margin: "0 0 12px", padding: "10px 14px", borderLeft: "4px solid var(--colorBrandBackground, #d7262d)", background: "var(--colorNeutralBackground1, #fff)" }}>
      Your first session is ready. The starting weights are placeholders: change them as you log.
    </p>
  );
}

export function ProfileCard({ store, revision }: { store: WritableStore; revision: number }) {
  const c = useCards();
  const f = useFlags();
  const [empty, setEmpty] = useState(false);
  useEffect(() => {
    let on = true;
    void (async () => {
      const p = parseProfile(await store.readProfileMd(await store.defaultAthlete()));
      if (on) setEmpty(!p.birthDate && !p.age && !p.heightCm && !p.weights.length);
    })().catch(() => undefined);
    return () => { on = false; };
  }, [store, revision]);
  if (!f.kind || !f.firstSetDone || f.cardOff || !empty) return null;
  return (
    <section className={c.card} aria-label="About you" style={{ margin: "0 0 12px" }}>
      <strong>Tell us a little about you</strong>
      <p style={{ margin: "4px 0 10px" }}>Optional. A date of birth, height and bodyweight help track progress. Skip it and nothing changes.</p>
      <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
        <Button as="a" href="#/profile/edit" appearance="primary" size="large" style={{ minHeight: 48 }}>Add details</Button>
        <Button as="a" href="#/profile/weight/new" size="large" style={{ minHeight: 48 }}>Add bodyweight</Button>
        <Button size="large" style={{ minHeight: 48 }} onClick={() => set(CARD_OFF, "1")}>Not now</Button>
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
