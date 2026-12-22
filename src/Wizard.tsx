// "Build my split": a short builder that lives inside the app (bottom bar and menu stay usable). Two ways in:
// you know how you want to train and build your own, or you don't yet and start on full body.
// It autosaves a draft on every change, so leaving at any point loses nothing.
import { useEffect, useState } from "react";
import { Button, Input, Select, tokens } from "@fluentui/react-components";
import { todayIso } from "../lib/dates";
import { parseProgram } from "../lib/program";
import type { WritableStore } from "../lib/store/fs-store";
import { STARTER, coverageNotes, exampleFor, formatReps, parseReps, planToLog, planToProgram, roundSets, templatePool, validatePlan, planIssueText, type Plan } from "../lib/templates";
import type { ExerciseNames } from "../lib/types";
import { fromKg, weightUnit } from "../lib/units";
import ConfirmDialog from "./ConfirmDialog";
import { clearDraft, freshDraft, loadDraft, saveDraft, stepNumber, stepsFor, withPlan, type Draft, type StepId } from "./shared/onboarding";
import Page from "./Page";
import { useSettings } from "./settings";
import { showToast } from "./toast";

const LEAD: Record<StepId, string> = { start: "How do you want to train?", sessions: "Your sessions", edit: "Edit your sessions", check: "Check and save" };
const field = { display: "block", fontSize: 13, fontWeight: 600 } as const;

function Choice({ label, checked, onClick }: { label: string; checked: boolean; onClick: () => void }) {
  return (
    <Button role="radio" aria-checked={checked} appearance={checked ? "primary" : "secondary"} size="large" onClick={onClick} style={{ width: "100%", minHeight: 56 }}>
      {label}
    </Button>
  );
}

function Stepper({ label, value, min, onChange }: { label: string; value: number; min: number; onChange: (n: number) => void }) {
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
      <Button size="large" style={{ minWidth: 48, minHeight: 48 }} aria-label={`Fewer ${label}`} disabled={value <= min} onClick={() => onChange(value - 1)}>−</Button>
      <strong aria-live="polite" style={{ minWidth: 28, textAlign: "center" }}>{value}</strong>
      <Button size="large" style={{ minWidth: 48, minHeight: 48 }} aria-label={`More ${label}`} onClick={() => onChange(value + 1)}>+</Button>
    </div>
  );
}

export default function Wizard({ store, library, revision, onChanged }: { store: WritableStore; library: ExerciseNames; revision: number; onChanged: () => void }) {
  const { units } = useSettings();
  const [d, setD] = useState<Draft>(() => loadDraft() ?? freshDraft());
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [repsText, setRepsText] = useState<Record<string, string>>({});
  const [confirm, setConfirm] = useState(false);
  const [rotPick, setRotPick] = useState("");
  const [hasProgram, setHasProgram] = useState(false);
  useEffect(() => { saveDraft(d); }, [d]);
  useEffect(() => { window.scrollTo(0, 0); }, [d.step]); // each step starts at its top, not where Next was tapped
  const [discard, setDiscard] = useState(false);
  useEffect(() => {
    void (async () => setHasProgram(parseProgram((await store.readProgramMd(await store.defaultAthlete())) ?? "").sessions.length > 0))().catch(() => undefined);
  }, [store, revision]);

  const set = (patch: Partial<Draft>) => setD((x) => ({ ...x, ...patch }));
  const ids = Object.entries(library).filter(([, e]) => !e.archived).map(([id]) => id).sort((x, y) => (library[x]?.name ?? x).localeCompare(library[y]?.name ?? y));
  const nameOf = (id: string) => library[id]?.name ?? id;
  const template = d.from === "own" || d.from === null ? null : exampleFor(d.from);
  const steps = stepsFor(d.from);
  const at = stepNumber(d);
  const plan = d.plan;

  const go = (by: 1 | -1) => {
    const step = steps[steps.indexOf(d.step) + by];
    if (!step) return;
    if (by === 1 && step === "edit") setRepsText({});
    setD((x) => ({ ...(step === "edit" ? withPlan(x) : x), step }));
  };

  // Picking how you want to train is the whole first step, so it moves straight on.
  const choose = (from: Draft["from"]) => {
    const step = stepsFor(from)[1]!;
    if (step === "edit") setRepsText({});
    setD((x) => {
      const next = { ...x, from };
      return { ...(step === "edit" ? withPlan(next) : next), step };
    });
  };

  const edit = (fn: (p: Plan) => Plan) => setD((x) => (x.plan ? { ...x, plan: fn(x.plan) } : x));
  const editSession = (si: number, fn: (s: Plan["sessions"][number]) => Plan["sessions"][number]) => edit((p) => ({ ...p, sessions: p.sessions.map((s, i) => (i === si ? fn(s) : s)) }));
  const rename = (si: number, name: string) => edit((p) => {
    const old = p.sessions[si]!.name;
    return { ...p, sessions: p.sessions.map((s, i) => (i === si ? { ...s, name } : s)), rotation: p.rotation.map((r) => (r === old ? name : r)) };
  });
  const removeSession = (si: number) => edit((p) => {
    const gone = p.sessions[si]!.name;
    return { ...p, sessions: p.sessions.filter((_, i) => i !== si), rotation: p.rotation.filter((r) => r !== gone) };
  });
  const uniqueName = (p: Plan, base: string) => {
    const taken = p.sessions.map((s) => s.name.toLowerCase());
    let n = base;
    for (let i = 2; taken.includes(n.toLowerCase()); i++) n = `${base} ${i}`;
    return n;
  };
  const addSession = () => edit((p) => { const name = uniqueName(p, "New session"); return { ...p, sessions: [...p.sessions, { name, description: "", slots: [] }], rotation: [...p.rotation, name] }; });
  const duplicateSession = (si: number) => edit((p) => {
    const src = p.sessions[si]!;
    const name = uniqueName(p, `${src.name} copy`);
    const sessions = [...p.sessions];
    sessions.splice(si + 1, 0, { ...src, name, slots: src.slots.map((k) => ({ ...k })) });
    const at = p.rotation.lastIndexOf(src.name);
    const rotation = [...p.rotation];
    rotation.splice(at < 0 ? rotation.length : at + 1, 0, name);
    return { ...p, sessions, rotation };
  });
  const moveRot = (i: number, dir: -1 | 1) => edit((p) => { const r = [...p.rotation]; [r[i], r[i + dir]] = [r[i + dir]!, r[i]!]; return { ...p, rotation: r }; });
  const kgFor = (exercise: string, from: Plan["sessions"][number]): number => from.slots.at(-1)?.kg ?? (library[exercise]?.mechanic === "isolation" ? 10 : 20);
  const addSlot = (si: number, exercise: string) => editSession(si, (s) => ({ ...s, slots: [...s.slots, { exercise, sets: 3, reps: [8, 12], kg: kgFor(exercise, s) }] }));

  const errors = plan ? validatePlan(plan).map(planIssueText) : [];

  const finish = async () => {
    if (!plan) return;
    setBusy(true);
    setError(null);
    try {
      const athlete = await store.defaultAthlete();
      await store.startSplit(athlete, planToProgram(plan));
      for (const k of plan.sessions.flatMap((s) => s.slots)) {
        const e = library[k.exercise];
        if (e) await store.saveExercise(k.exercise, e);
      }
      await store.replaceDay(athlete, todayIso(), planToLog(plan, todayIso()));
      clearDraft();
      localStorage.removeItem("tallylift.date");
      onChanged();
      showToast("New split started");
      location.hash = "#/today";
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
      setBusy(false);
    }
  };

  const sets = plan ? roundSets(plan, library) : {};
  const notes = plan ? coverageNotes(sets) : [];
  return (
    <Page title="Build my split" subtitle={`Step ${at.n} of ${at.of}`} lead={LEAD[d.step]}>
      <div style={{ display: "flex", flexDirection: "column", gap: 24 }}>
        {d.step === "start" && (
          <>
            <div role="radiogroup" aria-label="How do you want to train?" style={{ display: "flex", flexDirection: "column", gap: 24 }}>
              <Choice label="Build my own" checked={d.from === "own"} onClick={() => choose("own")} />
              <Choice label="I'm not sure yet" checked={d.from === STARTER} onClick={() => choose(STARTER)} />
              {template && template.id !== STARTER && <Choice label={`Selected: ${template.name}`} checked onClick={() => choose(template.id)} />}
            </div>
            <Button as="a" href="#/splits/~popular" size="large" style={{ width: "100%", minHeight: 56 }}>View popular workout splits</Button>
          </>
        )}
        {d.step === "sessions" && (
          <>
            <p style={{ margin: 0, fontSize: 14 }}>How many different sessions do you have? They come round in this order.</p>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10 }}>
              <strong>Sessions</strong>
              <Stepper label="sessions" value={d.customNames.length} min={1} onChange={(n) => set({ customNames: Array.from({ length: n }, (_, i) => d.customNames[i] ?? `Session ${i + 1}`) })} />
            </div>
            {d.customNames.map((n, i) => (
              <label key={i} style={field}>Session {i + 1} name
                <Input aria-label={`Session ${i + 1} name`} value={n} onChange={(_, v) => set({ customNames: d.customNames.map((x, j) => (j === i ? v.value : x)) })} size="large" style={{ width: "100%", minHeight: 48, marginTop: 4 }} />
              </label>
            ))}
            <p style={{ margin: 0, fontSize: 14 }}>You pick the exercises, sets and reps on the next step.</p>
          </>
        )}
        {d.step === "edit" && plan && (
          <>
            <section aria-label="Split" style={{ margin: 0 }}>
              <label style={field}>Split name
                <Input aria-label="Split name" value={plan.name} onChange={(_, v) => edit((p) => ({ ...p, name: v.value }))} size="large" style={{ width: "100%", minHeight: 48, marginTop: 4 }} />
              </label>
              <p style={{ margin: "6px 0 0", fontSize: 14 }}>Starting weights are placeholders.</p>
            </section>
            {plan.sessions.map((s, si) => {
              const pool = templatePool(template, s.name).filter((id) => !s.slots.some((k) => k.exercise === id));
              return (
                <section key={si} aria-label={`Session ${si + 1}`} style={{ display: "flex", flexDirection: "column", gap: 8, padding: "10px 0", borderTop: "1px solid rgba(128,128,128,.4)" }}>
                  <label style={field}>Session {si + 1} name
                    <Input aria-label={`Session ${si + 1} name`} value={s.name} onChange={(_, v) => rename(si, v.value)} size="large" style={{ width: "100%", minHeight: 48, marginTop: 4 }} />
                  </label>
                  <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10 }}>
                    <strong>{s.slots.length} {s.slots.length === 1 ? "exercise" : "exercises"}</strong>
                    <span style={{ display: "flex", gap: 8 }}>
                      <Button size="large" style={{ minWidth: 48, minHeight: 48 }} aria-label={`Fewer exercises in ${s.name || `session ${si + 1}`}`} disabled={!s.slots.length} onClick={() => editSession(si, (x) => ({ ...x, slots: x.slots.slice(0, -1) }))}>−</Button>
                      <Button size="large" style={{ minWidth: 48, minHeight: 48 }} aria-label={`More exercises in ${s.name || `session ${si + 1}`}`} disabled={!pool.length} onClick={() => addSlot(si, pool[0]!)}>+</Button>
                    </span>
                  </div>
                  {s.slots.map((k, ki) => {
                    const key = `${si}:${ki}`;
                    const same = ids.filter((id) => library[id]?.primaryMuscles?.[0] === library[k.exercise]?.primaryMuscles?.[0]);
                    const rest = ids.filter((id) => !same.includes(id));
                    const label = `${s.name || `Session ${si + 1}`} exercise ${ki + 1}`;
                    return (
                      <div key={ki} role="group" aria-label={label} style={{ display: "flex", flexDirection: "column", gap: 6, padding: 8, border: "1px solid rgba(128,128,128,.4)", borderRadius: 8 }}>
                        <Select aria-label={`${label} name`} value={k.exercise} onChange={(_, v) => editSession(si, (x) => ({ ...x, slots: x.slots.map((y, j) => (j === ki ? { ...y, exercise: v.value } : y)) }))} size="large" style={{ width: "100%", minHeight: 48 }}>
                          <optgroup label="Same muscle">{same.map((id) => <option key={id} value={id}>{nameOf(id)}</option>)}</optgroup>
                          <optgroup label="Other exercises">{rest.map((id) => <option key={id} value={id}>{nameOf(id)}</option>)}</optgroup>
                        </Select>
                        <div style={{ display: "flex", gap: 8 }}>
                          <label style={{ ...field, flex: 1 }}>Sets
                            <Input aria-label={`${label} sets`} inputMode="numeric" value={String(k.sets)} onChange={(_, v) => { const n = Number(v.value); editSession(si, (x) => ({ ...x, slots: x.slots.map((y, j) => (j === ki ? { ...y, sets: Number.isFinite(n) ? n : 0 } : y)) })); }} size="large" style={{ width: "100%", minHeight: 48 }} />
                          </label>
                          <label style={{ ...field, flex: 1 }}>Reps
                            <Input aria-label={`${label} reps`} value={repsText[key] ?? formatReps(k.reps)} onChange={(_, v) => { setRepsText((t) => ({ ...t, [key]: v.value })); const r = parseReps(v.value); if (r) editSession(si, (x) => ({ ...x, slots: x.slots.map((y, j) => (j === ki ? { ...y, reps: r } : y)) })); }} size="large" style={{ width: "100%", minHeight: 48 }} />
                          </label>
                        </div>
                        {repsText[key] !== undefined && !parseReps(repsText[key]!) && <p role="alert" style={{ margin: 0, color: "crimson", fontSize: 14 }}>Reps like 8 or 8-12</p>}
                        <div style={{ display: "flex", gap: 6 }}>
                          <Button size="large" style={{ flex: 1, minWidth: 0, minHeight: 48, padding: 0 }} aria-label={`Move ${label} up`} disabled={ki === 0} onClick={() => editSession(si, (x) => { const l = [...x.slots]; [l[ki - 1], l[ki]] = [l[ki]!, l[ki - 1]!]; return { ...x, slots: l }; })}>Up</Button>
                          <Button size="large" style={{ flex: 1, minWidth: 0, minHeight: 48, padding: 0 }} aria-label={`Move ${label} down`} disabled={ki === s.slots.length - 1} onClick={() => editSession(si, (x) => { const l = [...x.slots]; [l[ki + 1], l[ki]] = [l[ki]!, l[ki + 1]!]; return { ...x, slots: l }; })}>Down</Button>
                          <Button size="large" style={{ flex: 1, minWidth: 0, minHeight: 48, padding: 0 }} aria-label={`Remove ${label}`} onClick={() => { setRepsText({}); editSession(si, (x) => ({ ...x, slots: x.slots.filter((_, j) => j !== ki) })); }}>Remove</Button>
                        </div>
                        <small>{k.kg > 0 ? `Starts at about ${fromKg(k.kg, units)} ${weightUnit(units)}` : "Bodyweight"}</small>
                      </div>
                    );
                  })}
                  <div style={{ display: "flex", gap: 8 }}>
                    <Select aria-label={`Exercise to add to ${s.name || `session ${si + 1}`}`} defaultValue="" onChange={(e, v) => { if (v.value) { addSlot(si, v.value); e.target.value = ""; } }} size="large" style={{ flex: 1, minHeight: 48 }}>
                      <option value="">Add an exercise…</option>
                      {ids.map((id) => <option key={id} value={id}>{nameOf(id)}</option>)}
                    </Select>
                  </div>
                  <div style={{ display: "flex", gap: 8 }}>
                    <Button size="large" style={{ flex: 1, minHeight: 48 }} aria-label={`Duplicate ${s.name || `session ${si + 1}`}`} onClick={() => duplicateSession(si)}>Duplicate session</Button>
                    <Button size="large" style={{ flex: 1, minHeight: 48 }} aria-label={`Remove ${s.name || `session ${si + 1}`} from the split`} disabled={plan.sessions.length <= 1} onClick={() => removeSession(si)}>Remove session</Button>
                  </div>
                </section>
              );
            })}
            <Button size="large" style={{ minHeight: 48 }} onClick={addSession}>Add session</Button>
            <section aria-label="Rotation" style={{ display: "flex", flexDirection: "column", gap: 8, padding: "10px 0", borderTop: "1px solid rgba(128,128,128,.4)" }}>
              <strong>Rotation</strong>
              <p style={{ margin: 0, fontSize: 14 }}>The order sessions come up. Train suggests the next one, and you can always do a different one. A session can appear more than once.</p>
              <ol aria-label="Rotation order" style={{ listStyle: "none", margin: 0, padding: 0, display: "flex", flexDirection: "column", gap: 6 }}>
                {plan.rotation.map((r, i) => (
                  <li key={i} style={{ display: "flex", alignItems: "center", gap: 6 }}>
                    <span style={{ flex: 1, fontWeight: 600 }}>{i + 1}. {r}</span>
                    <Button size="large" style={{ minWidth: 48, minHeight: 48 }} aria-label={`Move ${r} up in the rotation`} disabled={i === 0} onClick={() => moveRot(i, -1)}>Up</Button>
                    <Button size="large" style={{ minWidth: 48, minHeight: 48 }} aria-label={`Move ${r} down in the rotation`} disabled={i === plan.rotation.length - 1} onClick={() => moveRot(i, 1)}>Down</Button>
                    <Button size="large" style={{ minWidth: 48, minHeight: 48 }} aria-label={`Remove ${r} from the rotation`} onClick={() => edit((p) => ({ ...p, rotation: p.rotation.filter((_, k) => k !== i) }))}>Remove</Button>
                  </li>
                ))}
              </ol>
              <div style={{ display: "flex", gap: 8 }}>
                <Select aria-label="Session to add to the rotation" value={rotPick} onChange={(_, v) => setRotPick(v.value)} size="large" style={{ flex: 1, minHeight: 48 }}>
                  {plan.sessions.map((s) => <option key={s.name} value={s.name}>{s.name}</option>)}
                </Select>
                <Button size="large" style={{ minHeight: 48 }} onClick={() => edit((p) => ({ ...p, rotation: [...p.rotation, plan.sessions.some((s) => s.name === rotPick) ? rotPick : plan.sessions[0]!.name] }))}>Add to rotation</Button>
              </div>
            </section>
            {errors.length > 0 && <ul role="alert" style={{ margin: 0, paddingLeft: 20, color: "crimson" }}>{errors.map((e) => <li key={e}>{e}</li>)}</ul>}
          </>
        )}
        {d.step === "check" && plan && (
          <>
            <section aria-label="Sets per round" style={{ margin: 0 }}>
              <strong>Sets each time you go through the split</strong>
              <ul style={{ margin: "6px 0 0", paddingLeft: 20 }}>{Object.entries(sets).map(([g, n]) => <li key={g}>{g}: {n}</li>)}</ul>
            </section>
            <section aria-label="Notes" style={{ margin: 0 }}>
              {notes.length ? <ul style={{ margin: 0, paddingLeft: 20 }}>{notes.map((n) => <li key={n}>{n}</li>)}</ul> : <p style={{ margin: 0 }}>Every main muscle group gets work.</p>}
              <p style={{ margin: "8px 0 0", fontSize: 14 }}>You can change any of this later in Splits.</p>
              {hasProgram && <p style={{ margin: "8px 0 0", fontSize: 14 }}>Your current split is kept in Saved splits. Train follows the new one.</p>}
            </section>
          </>
        )}
        {error && <p role="alert" style={{ color: "crimson" }}>{error}</p>}
        <div aria-hidden="true" style={{ height: d.step === "start" ? 96 : 176 }} />
        <div style={{ position: "fixed", left: 0, right: 0, bottom: "calc(56px + env(safe-area-inset-bottom))", zIndex: 50, background: tokens.colorNeutralBackground3, padding: "16px 12px" }}>
          <div style={{ maxWidth: 1080, margin: "0 auto", display: "flex", flexDirection: "column", gap: 24 }}>
          <div style={{ display: "flex", gap: 16 }}>
            <Button as="a" href="#/today" size="large" style={{ flex: 1, minHeight: 56 }}>Save and exit</Button>
            <Button size="large" style={{ flex: 1, minHeight: 56 }} onClick={() => setDiscard(true)}>Discard draft</Button>
          </div>
          {d.step !== "start" && (
          <div style={{ display: "flex", gap: 16 }}>
            <Button size="large" style={{ flex: 1, minHeight: 56 }} onClick={() => go(-1)}>Back</Button>
            {d.step !== "check" ? (
              <Button appearance="primary" size="large" style={{ flex: 1, minHeight: 56 }} disabled={d.from === null || (d.step === "edit" && errors.length > 0)} onClick={() => go(1)}>Next</Button>
            ) : (
              <Button appearance="primary" size="large" style={{ flex: 1, minHeight: 56 }} disabled={busy || errors.length > 0} onClick={() => (hasProgram ? setConfirm(true) : void finish())}>{busy ? "Saving…" : "Start this split"}</Button>
            )}
          </div>
          )}
          </div>
        </div>
      </div>
      {discard && <ConfirmDialog title="Discard this draft?" text="Your sessions and edits are lost." confirm="Discard" danger onCancel={() => setDiscard(false)} onConfirm={() => { clearDraft(); location.hash = "#/today"; }} />}
      {confirm && <ConfirmDialog title="Start this new split?" text="Your current split is kept in Saved splits, with its history. Train follows the new split." confirm="Start new split" onCancel={() => setConfirm(false)} onConfirm={() => (setConfirm(false), void finish())} />}
    </Page>
  );
}
