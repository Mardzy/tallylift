// Splits and sessions: the sessions of your split, their exercise slots, in program.md.
import { useEffect, useState, type ReactNode } from "react";
import { Button, Input, Select, Textarea } from "@fluentui/react-components";
import { parseProgram, setSession, validateSlot, type Program, type ProgramSession, type Slot } from "../lib/program";
import type { WritableStore } from "../lib/store/fs-store";
import type { ExerciseNames } from "../lib/types";
import Page from "./Page";
import { showToast } from "./toast";

interface Data {
  athlete: string;
  program: Program;
  names: ExerciseNames;
}

function useProgram(store: WritableStore, revision: number): Data | { error: string } | null {
  const [state, setState] = useState<Data | { error: string } | null>(null);
  useEffect(() => {
    let on = true;
    (async () => {
      const athlete = await store.defaultAthlete();
      const [md, names] = await Promise.all([store.readProgramMd(athlete), store.readExerciseNames()]);
      return { athlete, program: parseProgram(md ?? ""), names };
    })().then(
      (d) => on && setState(d),
      (e: unknown) => on && setState({ error: e instanceof Error ? e.message : String(e) }),
    );
    return () => {
      on = false;
    };
  }, [store, revision]);
  return state;
}

export function Gate({ store, revision, children }: { store: WritableStore; revision: number; children: (d: Data) => ReactNode }) {
  const s = useProgram(store, revision);
  if (!s) return <p style={{ margin: "18px 2px" }}>Loading…</p>;
  if ("error" in s) return <p role="alert">Couldn't read your data: {s.error}</p>;
  return <>{children(s)}</>;
}

const enc = encodeURIComponent;
const field = { display: "block", margin: "0 0 14px", fontSize: 13, fontWeight: 600, textTransform: "uppercase", letterSpacing: ".04em" } as const;

/** Run a change on program.md; show a clear error when it fails. */
async function change(store: WritableStore, athlete: string, fn: (md: string) => string, onChanged: () => void): Promise<void> {
  await store.updateProgram(athlete, fn);
  onChanged();
}

// ---------- Slot form (new / edit) ----------

function SlotForm({ data, store, session, at, onChanged }: { data: Data; store: WritableStore; session: ProgramSession; at: { si: number; ki: number | null }; onChanged: () => void }) {
  const existing = at.ki === null ? null : (session.sections[at.si]?.slots[at.ki] ?? null);
  const choices = Object.entries(data.names).filter(([id, e]) => !e.archived || id === existing?.exercise).map(([id, e]) => [id, e.name] as const).sort((a, b) => a[1].localeCompare(b[1]));
  const [slot, setSlot] = useState<Slot>(existing ?? { exercise: choices[0]?.[0] ?? "", sets: "", rpe: "", notes: "" });
  const si = at.si;
  const [error, setError] = useState<string | null>(null);
  const set = (k: keyof Slot) => (v: string) => setSlot((s) => ({ ...s, [k]: v }));
  const save = async () => {
    const e = validateSlot(slot);
    setError(e);
    if (e) return;
    try {
      const secs = session.sections.length ? session.sections.map((x) => ({ ...x, slots: [...x.slots] })) : [{ name: "", slots: [] as Slot[] }];
      if (existing && at.ki !== null) secs[at.si]!.slots.splice(at.ki, 1);
      const target = existing && si === at.si && at.ki !== null ? at.ki : (secs[si]?.slots.length ?? 0);
      secs[si]!.slots.splice(target, 0, { ...slot, sets: slot.sets.trim(), rpe: slot.rpe.trim() });
      await change(store, data.athlete, (md) => setSession(md, session.name, { ...session, sections: secs }), onChanged);
      location.hash = `#/splits/${enc(session.name)}`;
      showToast(existing ? "Exercise saved" : "Exercise added");
    } catch (x) {
      setError(x instanceof Error ? x.message : String(x));
    }
  };
  return (
    <form onSubmit={(ev) => (ev.preventDefault(), void save())} noValidate>
      <label style={field}>Exercise
        <Select aria-label="Exercise" value={slot.exercise} onChange={(_, d) => set("exercise")(d.value)} size="large" style={{ width: "100%", minHeight: 48, marginTop: 4 }}>
          {choices.map(([id, nm]) => <option key={id} value={id}>{nm}</option>)}
        </Select>
      </label>
      <label style={field}>Sets x reps
        <Input aria-label="Sets x reps" placeholder="3 x 6–10" value={slot.sets} onChange={(_, d) => set("sets")(d.value)} size="large" style={{ width: "100%", minHeight: 48, marginTop: 4 }} />
      </label>
      <label style={field}>Target RPE (optional)
        <Input aria-label="Target RPE" value={slot.rpe} onChange={(_, d) => set("rpe")(d.value)} size="large" style={{ width: "100%", minHeight: 48, marginTop: 4 }} />
      </label>
      <label style={field}>Notes (optional)
        <Textarea aria-label="Notes" value={slot.notes} onChange={(_, d) => set("notes")(d.value)} resize="vertical" rows={3} style={{ width: "100%", marginTop: 4 }} />
      </label>
      {error && <p role="alert" style={{ color: "crimson" }}>{error}</p>}
      <div style={{ display: "flex", gap: 14 }}>
        <Button as="a" href={`#/splits/${enc(session.name)}`} size="large" style={{ flex: 1, minHeight: 52 }}>Cancel</Button>
        <Button type="submit" appearance="primary" size="large" style={{ flex: 2, minHeight: 52 }}>{existing ? "Save changes" : "Add exercise"}</Button>
      </div>
    </form>
  );
}

/** `slot` is "new-<section>" or "<section>-<index>". */
export function SlotFormPage({ store, revision, session, slot, onChanged }: { store: WritableStore; revision: number; session: string; slot: string; onChanged: () => void }) {
  return (
    <Gate store={store} revision={revision}>
      {(d) => {
        const s = d.program.sessions.find((x) => x.name === session);
        const m = slot.match(/^(new|\d+)-(\d+)$/);
        const at = m ? (m[1] === "new" ? { si: Number(m[2]), ki: null } : { si: Number(m[1]), ki: Number(m[2]) }) : null;
        const ok = s && at && (at.ki === null ? at.si === 0 || !!s.sections[at.si] : !!s.sections[at.si]?.slots[at.ki]);
        return (
          <Page title={at?.ki === null ? "Add exercise" : "Edit exercise"} subtitle={session}>
            {ok ? <SlotForm key={slot} data={d} store={store} session={s} at={at} onChanged={onChanged} /> : <p role="alert">No such exercise slot.</p>}
          </Page>
        );
      }}
    </Gate>
  );
}
