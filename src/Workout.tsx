// The phone workout screen: pick any exercise, log its sets one by one, fix or undo a set.
// Logging a set keeps you on the same exercise and moves to its next set.
import { useEffect, useState, type CSSProperties } from "react";
import type { WritableStore } from "../lib/store/fs-store";
import type { SessionRow } from "../lib/types";
import { useSession, useSessionIndex } from "./data/hooks";

const read = <T,>(key: string, fallback: T): T => {
  try {
    return JSON.parse(localStorage.getItem(key) ?? "") as T;
  } catch {
    return fallback;
  }
};
const write = (key: string, value: unknown) => localStorage.setItem(key, JSON.stringify(value));

const done = (r: SessionRow, manual: string[]) => manual.includes(r.id) || (r.did?.length ?? 0) >= r.goals.length;
const [LOAD, REPS] = [0, 1];
const split = (s: string | undefined): string[] => (s ?? "").split(" × ");
const digits = (s: string | undefined): string => s?.match(/^\d+/)?.[0] ?? "";

/** Start values for set `i`: the logged set when editing, else today's target, else the set before or last time. */
function prefill(row: SessionRow, i: number): { load: string; reps: string } {
  const logged = row.did?.[i];
  if (logged) return { load: split(logged)[LOAD] ?? "", reps: digits(split(logged)[REPS]) };
  const goal = row.goals[i];
  const before = split(row.did?.[i - 1]);
  const last = split(row.previous[i]);
  return {
    load: goal?.load ?? before[LOAD] ?? last[LOAD] ?? "",
    reps: digits(goal?.reps) || digits(before[REPS]) || digits(last[REPS]),
  };
}

const big: CSSProperties = { minHeight: 52, fontSize: 20, borderRadius: 10, border: "1px solid #888", boxSizing: "border-box" };
const card: CSSProperties = { border: "1px solid #8886", borderRadius: 12, padding: 12, margin: "12px 0" };

function Stepper({ label, value, onChange, step, mode }: { label: string; value: string; onChange: (v: string) => void; step: number; mode: "decimal" | "numeric" }) {
  const bump = (d: number) => onChange(String(Math.max(0, Math.round(((parseFloat(value) || 0) + d) * 100) / 100)));
  return (
    <label style={{ flex: 1, fontSize: 13 }}>
      {label}
      <div style={{ display: "flex", gap: 4 }}>
        <button type="button" aria-label={`${label} minus`} style={{ ...big, width: 44 }} onClick={() => bump(-step)}>−</button>
        <input style={{ ...big, width: "100%", minWidth: 0, textAlign: "center" }} inputMode={mode} value={value} onChange={(e) => onChange(e.target.value)} aria-label={label} />
        <button type="button" aria-label={`${label} plus`} style={{ ...big, width: 44 }} onClick={() => bump(step)}>+</button>
      </div>
    </label>
  );
}

function Entry({ row, index, editing, busy, onSave, onDelete, onCancel }: {
  row: SessionRow; index: number; editing: boolean; busy: boolean;
  onSave: (load: string, reps: string) => void; onDelete: () => void; onCancel: () => void;
}) {
  const start = prefill(row, index);
  const [load, setLoad] = useState(start.load);
  const [reps, setReps] = useState(start.reps);
  const ok = /^(BW(\s*[+-]\s*\d+(\.\d+)?)?|\d+(\.\d+)?)$/i.test(load.trim()) && /^\d+$/.test(reps.trim());
  return (
    <div style={{ ...card, borderColor: editing ? "orange" : "#2a7" }}>
      <strong>{editing ? `Editing set ${index + 1}` : `Set ${index + 1}${row.goals[index] ? ` · target ${row.goals[index]?.load} × ${row.goals[index]?.reps}` : " · extra set"}`}</strong>
      <div style={{ display: "flex", gap: 8, margin: "10px 0" }}>
        <Stepper label="Weight (kg)" value={load} onChange={setLoad} step={2.5} mode="decimal" />
        <Stepper label="Reps" value={reps} onChange={setReps} step={1} mode="numeric" />
      </div>
      <button style={{ ...big, width: "100%", fontWeight: 700 }} disabled={!ok || busy} onClick={() => onSave(load.trim(), reps.trim())}>
        {busy ? "Saving…" : editing ? `Update set ${index + 1}` : `Log set ${index + 1}`}
      </button>
      {!ok && <small>Weight like 62.5 (or BW+10) and whole reps.</small>}
      {editing && (
        <div style={{ display: "flex", gap: 8, marginTop: 8 }}>
          <button style={{ ...big, flex: 1 }} onClick={onCancel}>Cancel</button>
          <button style={{ ...big, flex: 1, color: "crimson" }} disabled={busy} onClick={onDelete}>Delete set</button>
        </div>
      )}
    </div>
  );
}

export default function Workout({ store, onSaved }: { store: WritableStore; onSaved: () => void }) {
  const index = useSessionIndex();
  const dates = index.data?.dates ?? [];
  const [pickedDate, setPickedDate] = useState<string | null>(() => read("tallylift.date", null));
  const date = pickedDate && dates.includes(pickedDate) ? pickedDate : (index.data?.initialDate ?? null);
  const session = useSession(date);
  const rows = session.data?.rows ?? [];
  const [manual, setManual] = useState<string[]>([]);
  const [selected, setSelected] = useState<string | null>(null);
  const [editing, setEditing] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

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

  if (index.error || session.error) return <main style={{ padding: 16 }}><p role="alert">Couldn't read your data: {(index.error ?? session.error)?.message}</p></main>;
  if (index.isSuccess && !date) return <main style={{ padding: 16 }}><h2>No planned sessions</h2><p>Add a log with a <code>## Plan</code> to the data folder, or use Quick add to log a set on any day.</p></main>;
  if (!session.data) return <main style={{ padding: 16 }}>Loading…</main>;

  // Open the exercise you chose; otherwise the first one not finished.
  const row = rows.find((r) => r.id === selected) ?? rows.find((r) => !done(r, manual)) ?? rows[0];
  if (!row) return null;
  const logged = row.did ?? [];
  const finished = done(row, manual);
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

  const run = async (job: (athlete: string) => Promise<unknown>, ok: string) => {
    if (!date) return;
    open(row.id); // stay on this exercise, even once its sets are all logged
    setBusy(true);
    setError(null);
    try {
      await job(await store.defaultAthlete());
      setMsg(ok);
      setEditing(null);
      onSaved();
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <main style={{ padding: "12px 12px 80px", font: "16px system-ui, sans-serif", maxWidth: 560, margin: "0 auto" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <h2 style={{ margin: 0 }}>{session.data.title}</h2>
        {dates.length > 1 && date ? (
          <select aria-label="Day" style={{ ...big, minHeight: 44, fontSize: 16 }} value={date} onChange={(e) => (setPickedDate(e.target.value), write("tallylift.date", e.target.value))}>
            {dates.map((d) => <option key={d}>{d}</option>)}
          </select>
        ) : (
          <span>{session.data.longDate}</span>
        )}
      </div>

      <nav aria-label="Exercises" style={{ display: "flex", gap: 8, overflowX: "auto", padding: "10px 0" }}>
        {rows.map((r, i) => (
          <button key={r.id} onClick={() => open(r.id)} aria-current={r.id === row.id} style={{ ...big, minHeight: 48, fontSize: 15, flex: "none", padding: "0 12px", fontWeight: r.id === row.id ? 700 : 400, outline: r.id === row.id ? "2px solid #2a7" : "none" }}>
            {i + 1} · {r.name} {done(r, manual) ? "✓" : `${r.did?.length ?? 0}/${r.goals.length}`}
          </button>
        ))}
      </nav>

      <h3 style={{ margin: "4px 0" }}>{row.name} <small style={{ fontWeight: 400 }}>{row.kit}{row.side ? ` · ${row.side}` : ""}</small></h3>
      <ol style={{ listStyle: "none", padding: 0, margin: 0 }}>
        {Array.from({ length: Math.max(row.goals.length, logged.length) }, (_, i) => (
          <li key={i} style={{ display: "flex", gap: 8, alignItems: "center", minHeight: 48, borderBottom: "1px solid #8884", opacity: i === at && editing === null ? 1 : 0.9 }}>
            <span style={{ width: 24 }}>{i + 1}</span>
            <span style={{ flex: 1, fontSize: 14 }}>
              target {row.goals[i] ? `${row.goals[i]?.load} × ${row.goals[i]?.reps}` : "–"}
              {row.previous[i] && <> · last {row.previous[i]}</>}
            </span>
            {logged[i] ? (
              <button style={{ ...big, minHeight: 44, fontSize: 16, fontWeight: 700, color: "#2a7", padding: "0 10px" }} onClick={() => setEditing(i)} aria-label={`Edit set ${i + 1}`}>
                ✓ {logged[i]} ✎
              </button>
            ) : (
              <span style={{ opacity: 0.6 }}>{i === at ? "next" : ""}</span>
            )}
          </li>
        ))}
      </ol>

      <Entry
        key={`${row.id}-${at}-${editing !== null}-${logged[at] ?? ""}`}
        row={row}
        index={at}
        editing={editing !== null}
        busy={busy}
        onSave={(load, reps) =>
          void run((a) => (editing !== null ? store.updateSet(a, date ?? "", row.id, editing, { load, reps }) : store.appendSet(a, date ?? "", row.id, load, reps)), `${editing !== null ? "Updated" : "Saved"} set ${at + 1}: ${load} × ${reps}`)
        }
        onDelete={() => void run((a) => store.updateSet(a, date ?? "", row.id, at, null), `Deleted set ${at + 1}`)}
        onCancel={() => setEditing(null)}
      />

      {error && <p role="alert" style={{ color: "crimson" }}>Not saved: {error}</p>}

      <div style={{ display: "flex", gap: 8 }}>
        {finished ? (
          <>
            {manual.includes(row.id) && <button style={{ ...big, flex: 1 }} onClick={() => setManualDone(manual.filter((x) => x !== row.id))}>Reopen</button>}
            {next && <button style={{ ...big, flex: 2, fontWeight: 700 }} onClick={() => open(next.id)}>Next: {next.name} →</button>}
            {!next && <strong style={{ padding: 12 }}>All exercises done 🎉</strong>}
          </>
        ) : (
          <button style={{ ...big, flex: 1 }} onClick={() => (open(row.id), setManualDone([...manual, row.id]))}>Mark exercise done</button>
        )}
      </div>

      {msg && <div role="status" style={{ position: "fixed", left: 12, right: 12, bottom: "calc(16px + env(safe-area-inset-bottom))", background: "#222", color: "#fff", padding: 14, borderRadius: 10, textAlign: "center" }}>{msg}</div>}
    </main>
  );
}
