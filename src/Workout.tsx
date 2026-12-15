// The workout screen, in the app's own look (session header, cards, Last/Today/Did table) with
// logging on top: open any exercise, log its sets one by one, edit or delete a set.
// Logging a set keeps you on the same exercise and moves to its next set.
import { useEffect, useRef, useState } from "react";
import { Button, FluentProvider, Input, Select, makeStyles, makeStaticStyles, mergeClasses, tokens } from "@fluentui/react-components";
import { StaleLogError, type WritableStore } from "../lib/store/fs-store";
import type { SessionRow } from "../lib/types";
import Header from "./components/Header";
import { Kit, useStyles as usePhone } from "./components/PhoneSession";
import Rules from "./components/Rules";
import { useSession, useSessionIndex } from "./data/hooks";
import { usePageStyles } from "./pages/pageStyles";
import { displayFont, sessionTheme } from "./theme";
import { isComplete, planNext } from "../lib/active";
import { formatDate, todayIso } from "../lib/dates";
import { loadStep, showLoad, showSet, storeLoad, weightUnit } from "../lib/units";
import { DraftCard, FirstHint, ProfileCard, markSetLogged } from "./Onboarding";
import { NoSplit, RotationCard, UpNext, useSplitInfo } from "./TodayPlan";
import { useSettings } from "./settings";
import useDarkMode from "./useDarkMode";

const useGlobalStyles = makeStaticStyles({
  "*": { boxSizing: "border-box", minWidth: 0 },
  "html, body": { margin: 0 },
  body: { overflowX: "clip" },
});

const useStyles = makeStyles({
  page: { minHeight: "100vh", backgroundColor: tokens.colorNeutralBackground3, color: tokens.colorNeutralForeground1, font: "16px/1.5 Barlow, system-ui, sans-serif" },
  intro: { display: "flex", justifyContent: "space-between", gap: "8px", fontSize: "13px", color: tokens.colorNeutralForeground3, margin: "0 2px 10px" },
  list: { display: "flex", flexDirection: "column", gap: "8px", margin: 0, padding: 0, listStyle: "none" },
  rowButton: { backgroundColor: "transparent", border: "none", font: "inherit", color: "inherit", textAlign: "left", boxSizing: "border-box", width: "100%", minHeight: "52px", display: "flex", alignItems: "center", gap: "10px", padding: "10px 14px", cursor: "pointer" },
  activeRow: { backgroundColor: tokens.colorNeutralBackground2, boxShadow: `inset 3px 0 0 ${tokens.colorBrandBackground}` },
  logged: { backgroundColor: "transparent", border: "none", padding: 0, minHeight: "44px", font: "inherit", color: tokens.colorPaletteGreenForeground1, cursor: "pointer", display: "inline-flex", alignItems: "center", gap: "8px" },
  pencil: { fontSize: "13px", fontWeight: 600, color: tokens.colorNeutralForeground3, border: `1px solid ${tokens.colorNeutralStroke1}`, borderRadius: "999px", padding: "2px 10px", fontFamily: "Barlow, system-ui, sans-serif" },
  doneTag: { display: "block", font: "700 12px/1 Barlow, sans-serif", letterSpacing: ".08em", textTransform: "uppercase", color: tokens.colorPaletteGreenForeground1, marginBottom: "6px" },
  progress: { flex: "none", fontSize: "13px", fontWeight: 600, color: tokens.colorNeutralForeground3 },
  circle: { flex: "none", width: "20px", height: "20px", borderRadius: "50%", border: `2px solid ${tokens.colorNeutralStroke1}` },
  entry: { marginTop: "12px", paddingTop: "10px", borderTop: `1px solid ${tokens.colorNeutralStroke2}` },
  fields: { display: "flex", flexDirection: "column", gap: "18px", margin: "10px 0 22px" },
  field: { display: "block", fontSize: "12px", fontWeight: 600, textTransform: "uppercase", letterSpacing: ".04em", color: tokens.colorNeutralForeground3 },
  stepper: { display: "flex", gap: "14px", marginTop: "6px", alignItems: "stretch" },
  input: { flex: 1 },
  actions: { display: "flex", gap: "14px", marginTop: "22px" },
  error: { color: tokens.colorPaletteRedForeground1 },
  toast: { position: "fixed", left: "12px", right: "12px", bottom: "calc(76px + env(safe-area-inset-bottom))", background: tokens.colorNeutralBackground6, color: tokens.colorNeutralForeground1, border: `1px solid ${tokens.colorNeutralStroke1}`, padding: "14px", borderRadius: "10px", textAlign: "center", fontWeight: 600, zIndex: 20 },
});

const read = <T,>(key: string, fallback: T): T => {
  try {
    return JSON.parse(localStorage.getItem(key) ?? "") as T;
  } catch {
    return fallback;
  }
};
const write = (key: string, value: unknown) => localStorage.setItem(key, JSON.stringify(value));

/** One row per set: Set | Last (muted) | Today. A logged set replaces its target in big green type; tap it to edit. */
function WorkoutTable({ row, active, onEdit }: { row: SessionRow; active: number | null; onEdit: (set: number) => void }) {
  const p = usePhone();
  const s = useStyles();
  const lines = Math.max(row.goals.length, row.did?.length ?? 0);
  const hasLast = row.previous.length > 0;
  const { units } = useSettings();
  return (
    <table className={p.table}>
      <thead>
        <tr>
          <th className={p.th} scope="col">Set</th>
          {hasLast && <th className={p.th} scope="col">Last {row.previousDate && <span className={p.thDate}>· {row.previousDate}</span>}</th>}
          <th className={p.th} scope="col">Today</th>
        </tr>
      </thead>
      <tbody>
        {Array.from({ length: lines }, (_, i) => {
          const goal = row.goals[i];
          const did = row.did?.[i];
          return (
            <tr key={i} aria-current={active === i ? "step" : undefined} className={active === i ? s.activeRow : undefined}>
              <td className={mergeClasses(p.td, p.setNo)} style={{ paddingLeft: 8 }}>{i + 1}</td>
              {hasLast && <td className={mergeClasses(p.td, p.last)}>{showSet(row.previous[i] ?? "", units)}</td>}
              <td className={mergeClasses(p.td, p.target, p.targetCurrent)}>
                {did ? (
                  <>
                  <button type="button" aria-label={`Edit set ${i + 1}`} className={s.logged} onClick={() => onEdit(i)}>
                    <span aria-hidden>✓</span> {showSet(did, units)} <span aria-hidden className={s.pencil}>✎ Edit</span>
                  </button>
                  {goal && <span className={p.note}>target {showLoad(goal.load, units)} × {goal.reps}</span>}
                  </>
                ) : (
                  <>
                    {goal && `${showLoad(goal.load, units)} × ${goal.reps}`}
                    {goal?.note && <span className={p.note}>{goal.note}</span>}
                  </>
                )}
              </td>
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}

const done = (r: SessionRow, manual: string[]) => manual.includes(r.id) || (r.did?.length ?? 0) >= r.goals.length;
const split = (s: string | undefined): string[] => (s ?? "").split(" × ");
const digits = (s: string | undefined): string => s?.match(/^\d+/)?.[0] ?? "";

/** A logged set as the page shows it ("62.5 × 8"), for the store to check it is still the set at that number. */
const shownSet = (did: string | undefined) => (did ? { load: split(did)[0] ?? "", reps: split(did)[1] ?? "" } : undefined);

/** Start values for set `i`: the logged set when editing, else today's target, else the set before or last time. */
function prefill(row: SessionRow, i: number): { load: string; reps: string } {
  const logged = row.did?.[i];
  if (logged) return { load: split(logged)[0] ?? "", reps: digits(split(logged)[1]) };
  const goal = row.goals[i];
  const before = split(row.did?.[i - 1]);
  const last = split(row.previous[i]);
  return { load: goal?.load ?? before[0] ?? last[0] ?? "", reps: digits(goal?.reps) || digits(before[1]) || digits(last[1]) };
}

/** "bw - 5" -> "BW-5", "62,5" -> "62.5": the form accepts spaces, lower case and a decimal comma; the log format doesn't. Quick add uses it too. */
export const normLoad = (load: string) => load.replace(/\s+/g, "").replace(/^bw/i, "BW").replace(/(\d),(\d)/g, "$1.$2");

function Stepper({ label, value, onChange, step, mode }: { label: string; value: string; onChange: (v: string) => void; step: number; mode: "decimal" | "numeric" }) {
  const s = useStyles();
  const { leftHanded } = useSettings();
  const bump = (d: number) => onChange(String(Math.max(0, Math.round(((parseFloat(value) || 0) + d) * 100) / 100)));
  return (
    <label className={s.field}>
      {label}
      <div className={s.stepper} style={leftHanded ? { flexDirection: "row-reverse" } : undefined}>
        <Button size="large" style={{ minWidth: 56, width: 56, height: 56, padding: 0, fontSize: 24 }} aria-label={`${label} minus`} onClick={() => bump(-step)}>−</Button>
        <Input className={s.input} style={{ minWidth: 0, flex: 1, height: 56 }} input={{ style: { fontSize: 22, textAlign: "center", fontFamily: displayFont, fontWeight: 700 } }} size="large" inputMode={mode} value={value} onChange={(_, d) => onChange(d.value)} aria-label={label} />
        <Button size="large" style={{ minWidth: 56, width: 56, height: 56, padding: 0, fontSize: 24 }} aria-label={`${label} plus`} onClick={() => bump(step)}>+</Button>
      </div>
    </label>
  );
}

function Entry({ row, index, editing, busy, hold, onSave, onDelete, onCancel }: {
  row: SessionRow; index: number; editing: boolean; busy: boolean; hold: boolean;
  onSave: (load: string, reps: string) => void; onDelete: () => void; onCancel: () => void;
}) {
  const s = useStyles();
  const { leftHanded } = useSettings();
  const actionsStyle = leftHanded ? { flexDirection: "row-reverse" as const } : undefined;
  const { units } = useSettings();
  const start = prefill(row, index);
  const shownLoad = showLoad(start.load, units);
  const [load, setLoad] = useState(shownLoad);
  const [reps, setReps] = useState(start.reps);
  const ok = /^(BW(\s*[+-]\s*\d+([.,]\d+)?)?|\d+([.,]\d+)?)$/i.test(load.trim()) && /^\d+$/.test(reps.trim());
  // An untouched weight goes back as it was in kg: converting the rounded lb value back would turn 62.5 into 62.51.
  const toStore = () => (load === shownLoad && start.load ? start.load : storeLoad(normLoad(load), units));
  const goal = row.goals[index];
  return (
    <div className={s.entry}>
      <strong>{editing ? `Editing set ${index + 1}` : `Set ${index + 1}${goal ? ` · target ${showLoad(goal.load, units)} × ${goal.reps}` : " · extra set"}`}</strong>
      <div className={s.fields}>
        <Stepper label={`Weight (${weightUnit(units)})`} value={load} onChange={setLoad} step={loadStep(units)} mode="decimal" />
        <Stepper label="Reps" value={reps} onChange={setReps} step={1} mode="numeric" />
      </div>
      <Button appearance="primary" size="large" style={{ width: "100%", minHeight: 60, fontSize: 18 }} disabled={!ok || busy || hold} onClick={() => onSave(toStore(), reps.trim())}>
        {busy ? "Saving…" : editing ? `Update set ${index + 1}` : `Log set ${index + 1}`}
      </Button>
      {!ok && <small>Weight like 62.5 (or BW+10) and whole reps.</small>}
      {editing && (
        <div className={s.actions} style={actionsStyle}>
          <Button size="large" style={{ flex: 1 }} onClick={onCancel}>Cancel</Button>
          <Button size="large" style={{ flex: 1 }} disabled={busy || hold} onClick={onDelete}>Delete set</Button>
        </div>
      )}
    </div>
  );
}

/** `day`: a past (or any chosen) day opened from Results. Without it this is Train: the active workout. */
export default function Workout({ store, onSaved, revision = 0, day }: { store: WritableStore; onSaved: () => void; revision?: number; day?: string }) {
  useGlobalStyles();
  const s = useStyles();
  const p = usePhone();
  const page = usePageStyles();
  const dark = useDarkMode();
  const { leftHanded, units } = useSettings();
  const index = useSessionIndex();
  const split = useSplitInfo(store, revision);
  // Nothing active (no day, or the newest one is finished and older than today): offer the split's next session.
  // It is only written when tapped (UpNext), so opening the app never leaves a planned day behind.
  const [proposal, setProposal] = useState<{ date: string; text: string } | null>(null);
  useEffect(() => {
    if (day) return;
    let on = true;
    void (async () => {
      const athlete = await store.defaultAthlete();
      const next = planNext(await store.readLogs(athlete), await store.readProgramMd(athlete), todayIso());
      if (on) setProposal(next);
    })().catch(() => { /* the screen below reports read errors */ });
    return () => { on = false; };
  }, [store, revision, day]);
  const dates = index.data?.dates ?? [];
  const [pickedDate, setPickedDate] = useState<string | null>(null);
  useEffect(() => {
    // The Train tab always means the active workout, even when a day was picked with the day selector.
    const back = () => setPickedDate(null);
    addEventListener("tallylift-today", back);
    return () => removeEventListener("tallylift-today", back);
  }, []);
  const date = day ? (dates.includes(day) ? day : null) : pickedDate && dates.includes(pickedDate) ? pickedDate : (index.data?.initialDate ?? null);
  const activeDay = index.data?.initialDate ?? null;
  const session = useSession(date);
  const rows = session.data?.rows ?? [];
  const [manual, setManual] = useState<string[]>([]);
  const [selected, setSelected] = useState<string | null>(null);
  const [editing, setEditing] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);
  const saving = useRef(false);
  const [cooldown, setCooldown] = useState(false);
  useEffect(() => {
    if (!cooldown) return;
    const t = setTimeout(() => setCooldown(false), 400);
    return () => clearTimeout(t);
  }, [cooldown]);
  // The day as shown when a save finished. Until the page has read the day again, the form still shows the old set
  // number, so a tap would log the same set twice: hold the buttons until the new data arrives (at most 3 s).
  const [shownAtSave, setShownAtSave] = useState<object | null>(null);
  useEffect(() => {
    if (!shownAtSave) return;
    const t = setTimeout(() => setShownAtSave(null), 3000);
    return () => clearTimeout(t);
  }, [shownAtSave]);
  const [msg, setMsg] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const theme = sessionTheme(session.data?.title, dark);
  const hold = cooldown || (shownAtSave !== null && shownAtSave === session.data);

  useEffect(() => {
    if (!date) return;
    setManual(read(`tallylift.done.${date}`, []));
    setSelected(read(`tallylift.ex.${date}`, null));
    setEditing(null);
  }, [date]);
  useEffect(() => {
    if (!msg) return;
    const t = setTimeout(() => setMsg(null), 2500);
    return () => clearTimeout(t);
  }, [msg]);
  useEffect(() => {
    document.documentElement.style.background = theme.colorNeutralBackground3;
  }, [theme]);

  const frame = (body: React.ReactNode) => <FluentProvider theme={theme} className={s.page}>{body}</FluentProvider>;
  if (index.error || session.error) return frame(<main style={{ padding: 16 }}><p role="alert">Couldn't read your data: {(index.error ?? session.error)?.message}</p></main>);
  // Nothing to follow: no days yet, or the split is paused/ended and the newest day is finished.
  const newestDay = dates.at(-1);
  const newestFinished = !!newestDay && isComplete(split?.logs[newestDay]);
  const splitOff = !!split?.program && split.program.status !== "active" && split.program.sessions.length > 0;
  if (day && index.isSuccess && !date) return frame(<main className={page.main}><div className={page.wrap}><p role="alert">There is no workout logged on {formatDate(day)}.</p><Button as="a" href="#/history" size="large" style={{ minHeight: 48 }}>Back to Results</Button> <Button as="a" href="#/today" appearance="primary" size="large" style={{ minHeight: 48 }}>Back to today's workout</Button></div></main>);
  if (!day && !pickedDate && proposal && split && index.isSuccess) return frame(<UpNext store={store} info={split} plan={proposal} onChanged={() => { localStorage.removeItem("tallylift.date"); setPickedDate(null); setProposal(null); onSaved(); }} />);
  if (!day && index.isSuccess && (!date || (splitOff && newestFinished && date === newestDay))) return frame(<NoSplit store={store} info={split} onChanged={() => { localStorage.removeItem("tallylift.date"); setPickedDate(null); onSaved(); }} />);
  if (!session.data) return frame(<main style={{ padding: 16 }}>Loading…</main>);

  // Open the exercise you chose; otherwise the first one not finished.
  const row = rows.find((r) => r.id === selected) ?? rows.find((r) => !done(r, manual)) ?? rows[0];
  if (!row) return null;
  const logged = row.did ?? [];
  const at = editing ?? logged.length;
  const open = (id: string) => {
    setSelected(id);
    setEditing(null);
    if (date) write(`tallylift.ex.${date}`, id);
  };
  const setManualDone = (list: string[]) => {
    setManual(list);
    if (date) write(`tallylift.done.${date}`, list);
  };
  const next = rows.find((r) => r.id !== row.id && !done(r, manual));
  const doneCount = rows.filter((r) => done(r, manual)).length;

  const run = async (job: (athlete: string) => Promise<unknown>, ok: string) => {
    // A double tap must not log two sets: ignore taps while saving, and keep the button disabled for a
    // moment after, when the second tap would land on the next set's button.
    if (!date || saving.current || hold) return;
    saving.current = true;
    const shown = session.data ?? null;
    // Stay on this exercise, even once its sets are all logged. Not open(): that ends an edit, and a failed edit
    // must stay an edit (with what was typed) so a retry updates the set rather than logging a new one.
    setSelected(row.id);
    write(`tallylift.ex.${date}`, row.id);
    setBusy(true);
    setError(null);
    try {
      await job(await store.defaultAthlete());
      setMsg(ok);
      setCooldown(true);
      setShownAtSave(shown);
      setEditing(null);
      markSetLogged();
      onSaved();
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
      // The set was changed elsewhere (the coach, another device): show the day as it is now.
      if (e instanceof StaleLogError) session.refetch();
    } finally {
      saving.current = false;
      setBusy(false);
    }
  };

  return frame(
    <>
      <Header title={session.data.title} date={day || (date && activeDay && date !== activeDay) ? `Past workout · ${session.data.longDate}` : session.data.longDate} />
      <main className={page.main}>
        <div className={page.wrap}>
          {(day || (date && activeDay && date !== activeDay)) && (
            <section aria-label="Past workout" style={{ margin: "0 0 12px", padding: 12, border: "1px solid rgba(128,128,128,.5)", borderRadius: 8, display: "flex", flexDirection: "column", gap: 8 }}>
              <strong>Past workout, {date ? formatDate(date) : ""}</strong>
              <span>You are looking at an earlier day, not the workout you are doing now.</span>
              <Button as="a" href="#/today" appearance="primary" size="large" style={{ minHeight: 48 }} onClick={() => { setPickedDate(null); }}>Back to today's workout</Button>
            </section>
          )}
          {!day && <FirstHint />}
          {!day && <DraftCard />}
          {!day && split && date && <RotationCard store={store} info={split} date={date} sessionName={session.data.title} onChanged={() => { localStorage.removeItem("tallylift.date"); setPickedDate(null); onSaved(); }} />}
          {!day && <ProfileCard store={store} revision={revision} />}
          <div className={s.intro}>
            <span>
              5 easy warm-up reps · every set to failure
              {!day && dates.length > 1 && date && (
                <Select aria-label="Day" size="small" style={{ marginLeft: 8, minWidth: 130 }} value={date} onChange={(_, d) => setPickedDate(d.value)}>
                  {dates.map((d) => <option key={d}>{d}</option>)}
                </Select>
              )}
            </span>
            <span className={p.count}>{doneCount}/{rows.length} done</span>
          </div>
          <ol className={s.list} aria-label="Exercises">
            {rows.map((r) =>
              r.id !== row.id ? (
                <li key={r.id} className={mergeClasses(p.card, p.done)}>
                  <button type="button" className={s.rowButton} onClick={() => open(r.id)}>
                    {done(r, manual) ? <span className={p.tick} aria-label="Done">✓</span> : <span className={s.circle} />}
                    <span className={p.doneName}>{r.name}</span>
                    <span className={s.progress}>{done(r, manual) ? (r.did ?? []).map((d) => d.replace(/ × /g, "×")).join(" · ") || "done" : `${r.did?.length ?? 0}/${r.goals.length}`}</span>
                  </button>
                </li>
              ) : (
                <li key={r.id} className={mergeClasses(p.card, p.current)} aria-current="step">
                  {done(r, manual) ? <span className={s.doneTag}>✓ Done</span> : <span className={p.nowTag}>Now</span>}
                  <div className={p.titleRow}>
                    <h3 className={mergeClasses(p.name, p.nameCurrent)} style={{ margin: 0 }}>{r.name}</h3>
                    <Kit row={r} />
                    <a href={`#/exercises/${encodeURIComponent(r.id)}`} aria-label={`Details for ${r.name}`} style={{ display: "inline-flex", alignItems: "center", minHeight: 44, color: "inherit", fontSize: 14, fontWeight: 600 }}>Details</a>
                    <span className={s.progress}>{done(r, manual) ? "✓" : `${logged.length}/${r.goals.length}`}</span>
                  </div>
                  <WorkoutTable row={r} active={editing ?? (done(r, manual) ? null : logged.length)} onEdit={setEditing} />
                  <Entry
                    key={`${r.id}-${at}-${editing !== null}-${logged[at] ?? ""}`}
                    row={r}
                    index={at}
                    editing={editing !== null}
                    busy={busy}
                    hold={hold}
                    onSave={(load, reps) =>
                      void run((a) => (editing !== null ? store.updateSet(a, date ?? "", r.id, editing, { load, reps }, shownSet(logged[editing])) : store.appendSet(a, date ?? "", r.id, load, reps)), `${editing !== null ? "Updated" : "Saved"} set ${at + 1}: ${showLoad(load, units)} × ${reps}`)
                    }
                    onDelete={() => void run((a) => store.updateSet(a, date ?? "", r.id, at, null, shownSet(logged[at])), `Deleted set ${at + 1}`)}
                    onCancel={() => setEditing(null)}
                  />
                  {error && <p role="alert" className={s.error}>Not saved: {error}</p>}
                  <div className={s.actions} style={leftHanded ? { flexDirection: "row-reverse" } : undefined}>
                    {done(r, manual) ? (
                      <>
                        {manual.includes(r.id) && <Button size="large" style={{ flex: 1 }} onClick={() => setManualDone(manual.filter((x) => x !== r.id))}>Reopen</Button>}
                        {next ? <Button appearance="primary" size="large" style={{ flex: 2 }} onClick={() => open(next.id)}>Next: {next.name} →</Button> : <strong>Session complete</strong>}
                      </>
                    ) : (
                      <Button size="large" style={{ flex: 1 }} onClick={() => (open(r.id), setManualDone([...manual, r.id]))}>Mark exercise done</Button>
                    )}
                  </div>
                </li>
              ),
            )}
          </ol>
          <Rules setCount={session.data.setCount} />
          <p className={page.foot}>Weights in {weightUnit(units)}. Cables use the stack value; "Iso" means one arm at a time; an L/R pill means report each arm.</p>
        </div>
      </main>
      {msg && <div role="status" className={s.toast}>{msg}</div>}
    </>,
  );
}
