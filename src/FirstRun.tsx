// First run: welcome, how to start, and a five-step wizard that writes a real program.
import { useState } from "react";
import { Button, Select } from "@fluentui/react-components";
import { todayIso } from "../lib/dates";
import { upsertExerciseRow } from "../lib/exercise-edit";
import { buildPlan, coverageNotes, planToLog, planToProgram, suggestTemplate, weeklySets, type Answers, type Experience, type Goal, type Plan } from "../lib/templates";
import type { ExerciseNames } from "../lib/types";
import { fromKg, weightUnit } from "../lib/units";
import Page from "./Page";
import { useSettings } from "./settings";

const isAndroid = /android/i.test(navigator.userAgent);
const btn = { width: "100%", minHeight: 56 } as const;

export type StartKind = "wizard" | "empty";
export interface FirstRunProps {
  canPickFolder: boolean;
  library: ExerciseNames;
  onSample: () => Promise<void>;
  onFolder: () => Promise<void>;
  onStart: (files: Record<string, string>, kind: StartKind) => Promise<void>;
}

const COACH = (athlete: string) => JSON.stringify({ schema: 1, units: "kg", language: "en", default_athlete: athlete, athletes: { [athlete]: { name: "Me" } } }, null, 2) + "\n";

function Choice({ label, hint, checked, onClick }: { label: string; hint?: string; checked: boolean; onClick: () => void }) {
  return (
    <Button role="radio" aria-checked={checked} appearance={checked ? "primary" : "secondary"} size="large" onClick={onClick} style={{ width: "100%", minHeight: 56, justifyContent: "flex-start", textAlign: "left", height: "auto", padding: "8px 14px" }}>
      <span style={{ display: "block" }}>
        <span style={{ display: "block", fontWeight: 700 }}>{label}</span>
        {hint && <span style={{ display: "block", fontSize: 13, fontWeight: 400, opacity: 0.85 }}>{hint}</span>}
      </span>
    </Button>
  );
}

const STEPS = ["Your goal", "Your week", "Your experience", "Your split", "Check"];

function Wizard({ library, onBack, onDone }: { library: ExerciseNames; onBack: () => void; onDone: (plan: Plan) => Promise<void> }) {
  const { units } = useSettings();
  const [step, setStep] = useState(0);
  const [a, setA] = useState<Answers>({ goal: "muscle", days: 4, minutes: 60, experience: "beginner" });
  const [plan, setPlan] = useState<Plan | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const next = () => {
    if (step === 2) setPlan(buildPlan(suggestTemplate(a), a));
    setStep(step + 1);
  };
  const swap = (si: number, ki: number, exercise: string) => setPlan((p) => p && { ...p, sessions: p.sessions.map((s, i) => (i !== si ? s : { ...s, slots: s.slots.map((k, j) => (j === ki ? { ...k, exercise } : k)) })) });
  const ids = Object.entries(library).filter(([, e]) => !e.archived).map(([id]) => id).sort((x, y) => (library[x]?.name ?? x).localeCompare(library[y]?.name ?? y));
  const finish = async () => {
    if (!plan) return;
    setBusy(true);
    setError(null);
    try { await onDone(plan); } catch (e) { setError(e instanceof Error ? e.message : String(e)); setBusy(false); }
  };
  const sets = plan ? weeklySets(plan, library) : {};
  const notes = plan ? coverageNotes(sets) : [];
  return (
    <Page title="Build my split" subtitle={`Step ${step + 1} of 5`} lead={STEPS[step]!}>
      <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
        {step === 0 && (
          <div role="radiogroup" aria-label="Goal" style={{ display: "flex", flexDirection: "column", gap: 10 }}>
            {([["strength", "Get stronger", "Heavier sets on the big lifts."], ["muscle", "Build muscle", "Moderate weights, more reps."], ["general", "General fitness", "A balanced mix you can keep up."]] as [Goal, string, string][]).map(([g, l, h]) => (
              <Choice key={g} label={l} hint={h} checked={a.goal === g} onClick={() => setA({ ...a, goal: g })} />
            ))}
          </div>
        )}
        {step === 1 && (
          <>
            <strong>Days per week</strong>
            <div role="radiogroup" aria-label="Days per week" style={{ display: "flex", gap: 8 }}>
              {[2, 3, 4, 5, 6].map((d) => <Button key={d} role="radio" aria-checked={a.days === d} appearance={a.days === d ? "primary" : "secondary"} size="large" style={{ flex: 1, minWidth: 0, minHeight: 56 }} onClick={() => setA({ ...a, days: d })}>{d}</Button>)}
            </div>
            <strong>Session length</strong>
            <div role="radiogroup" aria-label="Session length" style={{ display: "flex", gap: 8 }}>
              {[30, 45, 60, 90].map((m) => <Button key={m} role="radio" aria-checked={a.minutes === m} appearance={a.minutes === m ? "primary" : "secondary"} size="large" style={{ flex: 1, minWidth: 0, minHeight: 56 }} onClick={() => setA({ ...a, minutes: m })}>{m} min</Button>)}
            </div>
          </>
        )}
        {step === 2 && (
          <div role="radiogroup" aria-label="Experience" style={{ display: "flex", flexDirection: "column", gap: 10 }}>
            {([["beginner", "New or returning", "Under a year of regular lifting."], ["intermediate", "Some experience", "One to three years."], ["advanced", "Experienced", "More than three years."]] as [Experience, string, string][]).map(([x, l, h]) => (
              <Choice key={x} label={l} hint={h} checked={a.experience === x} onClick={() => setA({ ...a, experience: x })} />
            ))}
          </div>
        )}
        {step === 3 && plan && (
          <>
            <section aria-label="Suggested split" style={{ margin: 0 }}>
              <strong>{plan.name}</strong>
              <p style={{ margin: "4px 0 0" }}>{plan.description}</p>
              <p style={{ margin: "4px 0 0", fontSize: 14 }}>Starting weights are placeholders. Change any exercise with its menu.</p>
            </section>
            {plan.sessions.map((s, si) => (
              <section key={s.name} aria-label={s.name} style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                <h3 style={{ margin: "8px 0 0", fontSize: 20 }}>{s.name}</h3>
                {s.slots.map((k, ki) => {
                  const same = ids.filter((id) => library[id]?.primaryMuscles?.[0] === library[k.exercise]?.primaryMuscles?.[0]);
                  const rest = ids.filter((id) => !same.includes(id));
                  return (
                    <label key={ki} style={{ display: "block", fontSize: 13 }}>
                      {k.sets} x {k.reps[0] === k.reps[1] ? k.reps[0] : `${k.reps[0]}–${k.reps[1]}`}{k.kg > 0 ? ` · about ${fromKg(k.kg, units)} ${weightUnit(units)}` : " · bodyweight"}
                      <Select aria-label={`${s.name} exercise ${ki + 1}`} value={k.exercise} onChange={(_, d) => swap(si, ki, d.value)} size="large" style={{ width: "100%", minHeight: 48, marginTop: 2 }}>
                        <optgroup label="Same muscle">{same.map((id) => <option key={id} value={id}>{library[id]?.name ?? id}</option>)}</optgroup>
                        <optgroup label="Other exercises">{rest.map((id) => <option key={id} value={id}>{library[id]?.name ?? id}</option>)}</optgroup>
                      </Select>
                    </label>
                  );
                })}
              </section>
            ))}
          </>
        )}
        {step === 4 && plan && (
          <>
            <section aria-label="Weekly sets" style={{ margin: 0 }}>
              <strong>Hard sets per week</strong>
              <ul style={{ margin: "6px 0 0", paddingLeft: 20 }}>{Object.entries(sets).map(([g, n]) => <li key={g}>{g}: {n}</li>)}</ul>
            </section>
            <section aria-label="Notes" style={{ margin: 0 }}>
              {notes.length ? <ul style={{ margin: 0, paddingLeft: 20 }}>{notes.map((n) => <li key={n}>{n}</li>)}</ul> : <p style={{ margin: 0 }}>Every main muscle group gets work.</p>}
              <p style={{ margin: "8px 0 0", fontSize: 14 }}>You can change any of this later in Splits.</p>
            </section>
          </>
        )}
        {error && <p role="alert" style={{ color: "crimson" }}>{error}</p>}
        <div style={{ display: "flex", gap: 12, marginTop: 6 }}>
          <Button size="large" style={{ flex: 1, minHeight: 56 }} onClick={() => (step === 0 ? onBack() : setStep(step - 1))}>Back</Button>
          {step < 4 ? (
            <Button appearance="primary" size="large" style={{ flex: 2, minHeight: 56 }} onClick={next}>Next</Button>
          ) : (
            <Button appearance="primary" size="large" style={{ flex: 2, minHeight: 56 }} disabled={busy} onClick={() => void finish()}>{busy ? "Building…" : "Build my split"}</Button>
          )}
        </div>
      </div>
    </Page>
  );
}

export default function FirstRun({ canPickFolder, library, onSample, onFolder, onStart }: FirstRunProps) {
  const [screen, setScreen] = useState<"welcome" | "start" | "wizard">("welcome");
  const [error, setError] = useState<string | null>(null);
  const run = (f: () => Promise<void>) => f().catch((e: unknown) => setError(e instanceof Error ? e.message : String(e)));

  if (screen === "wizard")
    return (
      <Wizard
        library={library}
        onBack={() => setScreen("start")}
        onDone={async (plan) => {
          const athlete = "me";
          let table: string | null = null;
          for (const k of plan.sessions.flatMap((s) => s.slots)) {
            const e = library[k.exercise];
            if (e) table = upsertExerciseRow(table, k.exercise, e);
          }
          await onStart({ ".coach.json": COACH(athlete), [`athletes/${athlete}/program.md`]: planToProgram(plan), [`athletes/${athlete}/log/${todayIso()}.md`]: planToLog(plan, todayIso()), ...(table ? { "exercises.md": table } : {}) }, "wizard");
        }}
      />
    );

  if (screen === "welcome")
    return (
      <Page title="TallyLift" subtitle="Welcome">
        <div style={{ display: "flex", flexDirection: "column", gap: 18, paddingTop: 24 }}>
          <p style={{ margin: 0, fontSize: 28, lineHeight: 1.2, fontWeight: 700 }}>Log sets fast. Your data stays yours.</p>
          <Button appearance="primary" size="large" style={btn} onClick={() => setScreen("start")}>Get started</Button>
        </div>
      </Page>
    );

  return (
    <Page title="TallyLift" subtitle="How do you want to start?" lead="Pick one. You can change everything later.">
      <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
        <Button appearance="primary" size="large" style={{ ...btn, minHeight: 64, fontSize: 19 }} onClick={() => setScreen("wizard")}>Build my split</Button>
        <p style={{ margin: "-6px 2px 0", fontSize: 14 }}>Answer five quick questions and get a split with starting weights, ready for today.</p>
        <Button size="large" style={btn} onClick={() => void run(() => onStart({ ".coach.json": COACH("me") }, "empty"))}>Start empty</Button>
        <Button size="large" style={btn} disabled aria-describedby="import-soon">Import a shared split</Button>
        <p id="import-soon" style={{ margin: "-6px 2px 0", fontSize: 14 }}>Coming soon.</p>
        <Button size="large" style={btn} onClick={() => void run(onSample)}>Try with sample data</Button>
        {canPickFolder && !isAndroid && <Button appearance="transparent" size="large" style={{ minHeight: 48 }} onClick={() => void run(onFolder)}>Use an existing data folder</Button>}
        <Button appearance="transparent" size="large" style={{ minHeight: 48 }} onClick={() => setScreen("welcome")}>Back</Button>
        {error && <p role="alert" style={{ color: "crimson" }}>{error}</p>}
      </div>
    </Page>
  );
}
