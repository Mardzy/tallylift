// A workout for today only: built on the fly, or from a copy of a session. It never changes the rotation or the saved sessions.
import { useEffect, useState } from "react";
import { Button, Input, Select } from "@fluentui/react-components";
import { planText } from "../lib/active";
import { todayIso } from "../lib/dates";
import { parseProgram, type Program, type ProgramSession } from "../lib/program";
import type { WritableStore } from "../lib/store/fs-store";
import { formatReps, parseReps } from "../lib/templates";
import type { ExerciseNames } from "../lib/types";
import Page from "./Page";
import { showToast } from "./toast";

interface Row { exercise: string; sets: string; reps: string }
const field = { display: "block", fontSize: 13, fontWeight: 600 } as const;

export default function OneOff({ store, library, onChanged }: { store: WritableStore; library: ExerciseNames; onChanged: () => void }) {
  const [program, setProgram] = useState<Program | null>(null);
  const [athlete, setAthlete] = useState("");
  const [name, setName] = useState("One-off workout");
  const [rows, setRows] = useState<Row[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [startedToday, setStartedToday] = useState(false);
  useEffect(() => {
    void (async () => {
      const a = await store.defaultAthlete();
      setAthlete(a);
      const md = await store.readProgramMd(a);
      setProgram(md ? parseProgram(md) : null);
      setStartedToday((await store.readLogs(a))[todayIso()]?.actual.some((x) => x.sets.length) ?? false);
    })().catch(() => undefined);
  }, [store]);
  const ids = Object.entries(library).filter(([, e]) => !e.archived).map(([id]) => id).sort((x, y) => (library[x]?.name ?? x).localeCompare(library[y]?.name ?? y));
  const nameOf = (id: string) => library[id]?.name ?? id;

  const copy = (s: ProgramSession) => {
    setName(`${s.name} (one-off)`);
    setRows(s.sections.flatMap((x) => x.slots).map((k) => {
      const m = k.sets.match(/(\d+)\s*[x×]\s*(\d+)(?:\s*[–-]\s*(\d+))?/i);
      return { exercise: k.exercise, sets: m?.[1] ?? "3", reps: m ? (m[3] ? `${m[2]}-${m[3]}` : m[2]!) : "8-12" };
    }));
  };
  const patch = (i: number, p: Partial<Row>) => setRows((r) => r.map((x, j) => (j === i ? { ...x, ...p } : x)));

  const start = async () => {
    const problems: string[] = [];
    if (!name.trim() || /[|#\n]/.test(name)) problems.push("Give the workout a name");
    if (!rows.length) problems.push("Add at least one exercise");
    rows.forEach((r, i) => {
      const n = Number(r.sets);
      if (!Number.isInteger(n) || n < 1 || n > 10) problems.push(`Exercise ${i + 1}: sets must be 1 to 10`);
      if (!parseReps(r.reps)) problems.push(`Exercise ${i + 1}: reps like 8 or 8-12`);
    });
    if (problems.length) return setError(problems.join(". "));
    setError(null);
    const session: ProgramSession = { name: name.trim(), description: "", extra: "", sections: [{ name: "", slots: rows.map((r) => ({ exercise: r.exercise, sets: `${r.sets} x ${formatReps(parseReps(r.reps)!)}`, rpe: "", notes: "" })) }] };
    const logs = await store.readLogs(athlete);
    const ok = await store.replaceDay(athlete, todayIso(), planText(session, logs, todayIso()));
    if (!ok) return setError("Today already has logged sets. A one-off can start tomorrow.");
    localStorage.removeItem("tallylift.date");
    onChanged();
    showToast(`${session.name} is ready`);
    location.hash = "#/today";
  };

  return (
    <Page title="One-off workout">
      <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
        <p style={{ margin: 0 }}>A workout for today only. Your rotation and saved sessions stay as they are. You can save it as a session afterwards.</p>
        {startedToday && <p role="alert" style={{ margin: 0, color: "crimson" }}>Today already has logged sets, so a one-off can't replace it.</p>}
        {program && program.sessions.length > 0 && (
          <label style={field}>Start from a copy of a session
            <Select aria-label="Copy a session" value="" onChange={(_, v) => { const s = program.sessions.find((x) => x.name === v.value); if (s) copy(s); }} size="large" style={{ width: "100%", minHeight: 48, marginTop: 4 }}>
              <option value="">Blank workout</option>
              {program.sessions.map((s) => <option key={s.name} value={s.name}>{s.name}</option>)}
            </Select>
          </label>
        )}
        <label style={field}>Name
          <Input aria-label="Workout name" value={name} onChange={(_, v) => setName(v.value)} size="large" style={{ width: "100%", minHeight: 48, marginTop: 4 }} />
        </label>
        {rows.map((r, i) => (
          <div key={i} role="group" aria-label={`Exercise ${i + 1}`} style={{ display: "flex", flexDirection: "column", gap: 6, padding: 8, border: "1px solid rgba(128,128,128,.4)", borderRadius: 8 }}>
            <Select aria-label={`Exercise ${i + 1} name`} value={r.exercise} onChange={(_, v) => patch(i, { exercise: v.value })} size="large" style={{ width: "100%", minHeight: 48 }}>
              {ids.map((id) => <option key={id} value={id}>{nameOf(id)}</option>)}
            </Select>
            <div style={{ display: "flex", gap: 8 }}>
              <label style={{ ...field, flex: 1 }}>Sets
                <Input aria-label={`Exercise ${i + 1} sets`} inputMode="numeric" value={r.sets} onChange={(_, v) => patch(i, { sets: v.value })} size="large" style={{ width: "100%", minHeight: 48 }} />
              </label>
              <label style={{ ...field, flex: 1 }}>Reps
                <Input aria-label={`Exercise ${i + 1} reps`} value={r.reps} onChange={(_, v) => patch(i, { reps: v.value })} size="large" style={{ width: "100%", minHeight: 48 }} />
              </label>
            </div>
            <div style={{ display: "flex", gap: 6 }}>
              <Button size="large" style={{ flex: 1, minWidth: 0, minHeight: 48, padding: 0 }} aria-label={`Move exercise ${i + 1} up`} disabled={i === 0} onClick={() => setRows((l) => { const n = [...l]; [n[i - 1], n[i]] = [n[i]!, n[i - 1]!]; return n; })}>Up</Button>
              <Button size="large" style={{ flex: 1, minWidth: 0, minHeight: 48, padding: 0 }} aria-label={`Move exercise ${i + 1} down`} disabled={i === rows.length - 1} onClick={() => setRows((l) => { const n = [...l]; [n[i + 1], n[i]] = [n[i]!, n[i + 1]!]; return n; })}>Down</Button>
              <Button size="large" style={{ flex: 1, minWidth: 0, minHeight: 48, padding: 0 }} aria-label={`Remove exercise ${i + 1}`} onClick={() => setRows((l) => l.filter((_, j) => j !== i))}>Remove</Button>
            </div>
          </div>
        ))}
        <Select aria-label="Add an exercise" value="" onChange={(_, v) => v.value && setRows((r) => [...r, { exercise: v.value, sets: "3", reps: "8-12" }])} size="large" style={{ width: "100%", minHeight: 48 }}>
          <option value="">Add an exercise…</option>
          {ids.map((id) => <option key={id} value={id}>{nameOf(id)}</option>)}
        </Select>
        {error && <p role="alert" style={{ color: "crimson", margin: 0 }}>{error}</p>}
        <div style={{ display: "flex", gap: 12 }}>
          <Button as="a" href="#/today" size="large" style={{ flex: 1, minHeight: 56 }}>Cancel</Button>
          <Button appearance="primary" size="large" style={{ flex: 2, minHeight: 56 }} disabled={startedToday} onClick={() => void start()}>Start workout</Button>
        </div>
      </div>
    </Page>
  );
}
