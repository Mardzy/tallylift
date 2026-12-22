// Spike screen: log one set (exercise, weight, reps) into a day's log file.
import { storeLoad, weightUnit } from "../lib/units";
import { useSettings } from "./settings";
import { useEffect, useRef, useState } from "react";
import type { WritableStore } from "../lib/store/fs-store";
import { section } from "../lib/parse-log";
import { normLoad } from "./features/train/entry";

const today = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};
const field = { display: "block", width: "100%", padding: 10, fontSize: 16, margin: "4px 0 12px", boxSizing: "border-box" } as const;

export default function LogSet({ store, dir, onSaved }: { store: WritableStore; dir: string; onSaved: () => void }) {
  const { units } = useSettings();
  const [date, setDate] = useState(today());
  const [names, setNames] = useState<string[]>([]);
  const [exercise, setExercise] = useState("");
  const [load, setLoad] = useState("");
  const [reps, setReps] = useState("");
  const [saved, setSaved] = useState<{ path: string; actual: string } | null>(null);
  const [error, setError] = useState<string | null>(null);
  // A double tap on Save must not log the set twice.
  const saving = useRef(false);
  const [busy, setBusy] = useState(false);
  // ...nor a second tap just after it: keep Save off for a moment once a save is done.
  const [cooldown, setCooldown] = useState(false);
  useEffect(() => {
    if (!cooldown) return;
    const t = setTimeout(() => setCooldown(false), 400);
    return () => clearTimeout(t);
  }, [cooldown]);

  // Planned day? Start from its first exercise.
  useEffect(() => {
    void store.readExerciseNames().then((all) => {
      const list = Object.entries(all).filter(([, e]) => !e.archived).map(([id]) => id).sort();
      setNames(list);
      setExercise((cur) => cur || (list[0] ?? ""));
      store.defaultAthlete().then((a) => store.readLogs(a)).then((logs) => {
        const first = logs[today()]?.plan[0]?.exercise;
        if (first && list.includes(first)) setExercise(first);
      }, () => {});
    });
  }, [store]);

  const save = async () => {
    if (saving.current || cooldown) return;
    saving.current = true;
    setBusy(true);
    setError(null);
    try {
      const athlete = await store.defaultAthlete();
      const text = await store.appendSet(athlete, date, exercise, storeLoad(normLoad(load), units), reps.trim());
      setCooldown(true);
      setSaved({ path: `${dir}/athletes/${athlete}/log/${date}.md`, actual: section(text, "Actual").trim() });
      onSaved();
    } catch (e) {
      setSaved(null);
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      saving.current = false;
      setBusy(false);
    }
  };

  return (
    <div style={{ font: "16px system-ui, sans-serif" }}>
      <h2>Log a set</h2>
      <label>Date<input style={field} type="date" value={date} onChange={(e) => setDate(e.target.value)} /></label>
      <label>Exercise
        <select style={field} value={exercise} onChange={(e) => setExercise(e.target.value)}>
          {names.map((n) => <option key={n}>{n}</option>)}
        </select>
      </label>
      <label>Weight ({weightUnit(units)})<input style={field} inputMode="decimal" value={load} onChange={(e) => setLoad(e.target.value)} placeholder={units === "metric" ? "62.5" : "135"} /></label>
      <label>Reps<input style={field} inputMode="numeric" value={reps} onChange={(e) => setReps(e.target.value)} placeholder="8" /></label>
      <button style={{ ...field, fontWeight: 700 }} disabled={busy || cooldown} onClick={() => void save()}>{busy ? "Saving…" : "Save set"}</button>
      {error && <p role="alert" style={{ color: "crimson" }}>{error}</p>}
      {saved && (
        <div role="status">
          <p>Saved to <code style={{ wordBreak: "break-all" }}>{saved.path}</code>. Read back, <code>## Actual</code> now holds:</p>
          <pre style={{ whiteSpace: "pre-wrap" }}>{saved.actual}</pre>
        </div>
      )}
    </div>
  );
}
