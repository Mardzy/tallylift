// Splits and sessions: the sessions of your split, their sections and exercise slots, in program.md.
import { useEffect, useState, type ReactNode } from "react";
import { Button, Input, Select, Textarea } from "@fluentui/react-components";
import { parseProgram, setRotation, setSplitInfo, setSession, moveSession, validateSession, validateSlot, type Program, type ProgramSession, type Slot } from "../lib/program";
import type { WritableStore } from "../lib/store/fs-store";
import type { ExerciseNames } from "../lib/types";
import ConfirmDialog from "./ConfirmDialog";
import Page, { useCards } from "./Page";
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
const block = { display: "block", margin: "0 0 8px" } as const;
const label = { margin: "0 0 4px", fontWeight: 700 } as const;
const field = { display: "block", margin: "0 0 14px", fontSize: 13, fontWeight: 600, textTransform: "uppercase", letterSpacing: ".04em" } as const;
const err = { color: "crimson", fontSize: 14, margin: "4px 0 0", textTransform: "none", fontWeight: 400 } as const;
const back = (href: string, text: string) => <a href={href} style={{ display: "inline-flex", alignItems: "center", minHeight: 48, color: "inherit", fontWeight: 600 }}>{text}</a>;
const count = (n: number, one: string) => `${n} ${one}${n === 1 ? "" : "s"}`;
const slotCount = (s: ProgramSession) => s.sections.reduce((n, x) => n + x.slots.length, 0);

/** Run a change on program.md; show a clear error when it fails. */
async function change(store: WritableStore, athlete: string, fn: (md: string) => string, onChanged: () => void): Promise<void> {
  await store.updateProgram(athlete, fn);
  onChanged();
}

// ---------- Splits: the split and its sessions ----------

export function Splits({ store, revision, onChanged }: { store: WritableStore; revision: number; onChanged: () => void }) {
  const c = useCards();
  return (
    <Page title="Splits" subtitle="Your training split" lead="The sessions that make up your week.">
      <Gate store={store} revision={revision}>
        {({ athlete, program, names }) => (
          <>
            <section className={c.card} aria-label="Split" style={block}>
              <p style={label}>{program.title || "Your split"}</p>
              {program.description && <p style={{ margin: "0 0 6px", whiteSpace: "pre-wrap" }}>{program.description}</p>}
              <div>Rotation: {program.rotation.length ? program.rotation.join(" → ") : "not set"}</div>
              <Button as="a" href="#/splits/~edit" size="large" style={{ minHeight: 48, marginTop: 10 }}>Edit split</Button>
            </section>
            <Button as="a" href="#/splits/new" appearance="primary" size="large" style={{ width: "100%", minHeight: 52, marginBottom: 10 }}>Add session</Button>
            {!program.sessions.length ? (
              <p style={{ margin: "18px 2px" }}>No sessions yet. Add your first session to build the split.</p>
            ) : (
              <ul style={{ display: "flex", flexDirection: "column", gap: 8, listStyle: "none", margin: 0, padding: 0 }}>
                {program.sessions.map((s, i) => (
                  <li key={s.name} className={c.card} style={{ padding: 0 }}>
                    <span style={{ float: "right", display: "flex" }}>
                      <Button size="large" style={{ minWidth: 48, minHeight: 48 }} aria-label={`Move ${s.name} up`} disabled={i === 0} onClick={() => void change(store, athlete, (md) => moveSession(md, s.name, -1), onChanged)}>Up</Button>
                      <Button size="large" style={{ minWidth: 48, minHeight: 48 }} aria-label={`Move ${s.name} down`} disabled={i === program.sessions.length - 1} onClick={() => void change(store, athlete, (md) => moveSession(md, s.name, 1), onChanged)}>Down</Button>
                    </span>
                    <a href={`#/splits/${enc(s.name)}`} aria-label={`Open ${s.name}`} style={{ display: "block", minHeight: 56, padding: "10px 14px", color: "inherit", textDecoration: "none" }}>
                      <div className={c.name}>{s.name}</div>
                      <div style={{ fontSize: 13, opacity: 0.75 }}>{count(slotCount(s), "exercise")}{s.description ? ` · ${s.description.split("\n")[0]}` : ""}</div>
                      <div style={{ fontSize: 14, marginTop: 4 }}>{s.sections.flatMap((x) => x.slots).map((k) => names[k.exercise]?.name ?? k.exercise).join(" · ")}</div>
                    </a>
                  </li>
                ))}
              </ul>
            )}
          </>
        )}
      </Gate>
    </Page>
  );
}

// ---------- Session form (new / edit) ----------

function SessionForm({ data, store, existing, onChanged }: { data: Data; store: WritableStore; existing: ProgramSession | null; onChanged: () => void }) {
  const [name, setName] = useState(existing?.name ?? "");
  const [description, setDescription] = useState(existing?.description ?? "");
  const [nameError, setNameError] = useState<string | null>(null);
  const [failure, setFailure] = useState<string | null>(null);
  const others = data.program.sessions.map((s) => s.name).filter((n) => n !== existing?.name);
  const save = async () => {
    const e = validateSession(name, others);
    setNameError(e);
    if (e) return;
    try {
      const next: ProgramSession = { ...(existing ?? { sections: [], extra: "" }), name: name.trim(), description: description.trim() } as ProgramSession;
      await change(store, data.athlete, (md) => setSession(md, existing?.name ?? null, next), onChanged);
      location.hash = `#/splits/${enc(next.name)}`;
      showToast(existing ? `Saved ${next.name}` : `Added ${next.name}`);
    } catch (x) {
      setFailure(x instanceof Error ? x.message : String(x));
    }
  };
  return (
    <form onSubmit={(ev) => (ev.preventDefault(), void save())} noValidate>
      <label style={field}>Name
        <Input aria-label="Name" aria-invalid={!!nameError} value={name} onChange={(_, d) => setName(d.value)} size="large" style={{ width: "100%", minHeight: 48, marginTop: 4 }} />
        {nameError && <p role="alert" style={err}>{nameError}</p>}
      </label>
      <label style={field}>Description (optional, markdown)
        <Textarea aria-label="Description" value={description} onChange={(_, d) => setDescription(d.value)} resize="vertical" rows={4} style={{ width: "100%", marginTop: 4 }} />
      </label>
      {failure && <p role="alert" style={{ color: "crimson" }}>Not saved: {failure}</p>}
      <div style={{ display: "flex", gap: 14 }}>
        <Button as="a" href={existing ? `#/splits/${enc(existing.name)}` : "#/splits"} size="large" style={{ flex: 1, minHeight: 52 }}>Cancel</Button>
        <Button type="submit" appearance="primary" size="large" style={{ flex: 2, minHeight: 52 }}>{existing ? "Save changes" : "Add session"}</Button>
      </div>
    </form>
  );
}

export function SessionFormPage({ store, revision, session, onChanged }: { store: WritableStore; revision: number; session: string | null; onChanged: () => void }) {
  return (
    <Page title={session ? "Edit session" : "Add session"} subtitle={session ?? "New session"}>
      <Gate store={store} revision={revision}>
        {(d) => {
          const existing = session ? (d.program.sessions.find((s) => s.name === session) ?? null) : null;
          if (session && !existing) return <p role="alert">No such session.</p>;
          return <SessionForm key={session ?? "new"} data={d} store={store} existing={existing} onChanged={onChanged} />;
        }}
      </Gate>
    </Page>
  );
}

// ---------- Session detail: sections and slots ----------

function SectionAdd({ onAdd }: { onAdd: (name: string) => void }) {
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  if (!open) return <Button size="large" style={{ minHeight: 48, width: "100%" }} onClick={() => setOpen(true)}>Add section</Button>;
  return (
    <div style={{ display: "flex", gap: 10 }}>
      <Input aria-label="Section name" value={name} onChange={(_, d) => setName(d.value)} size="large" style={{ flex: 1, minHeight: 48 }} placeholder="Section name" />
      <Button appearance="primary" size="large" style={{ minHeight: 48 }} disabled={!name.trim() || /[|#\n]/.test(name)} onClick={() => (onAdd(name.trim()), setName(""), setOpen(false))}>Add</Button>
    </div>
  );
}

function SessionDetail({ data, store, session, onChanged }: { data: Data; store: WritableStore; session: ProgramSession; onChanged: () => void }) {
  const c = useCards();
  const [confirm, setConfirm] = useState<"session" | number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const names = data.names;
  const apply = async (next: ProgramSession, then?: () => void) => {
    setError(null);
    try {
      await change(store, data.athlete, (md) => setSession(md, session.name, next), onChanged);
      then?.();
    } catch (x) {
      setError(x instanceof Error ? x.message : String(x));
    }
  };
  const withSections = (fn: (s: ProgramSession["sections"]) => ProgramSession["sections"]): ProgramSession => ({ ...session, sections: fn(session.sections.map((x) => ({ ...x, slots: [...x.slots] }))) });
  const move = (si: number, ki: number, d: -1 | 1) => apply(withSections((secs) => { const l = secs[si]!.slots; [l[ki], l[ki + d]] = [l[ki + d]!, l[ki]!]; return secs; }));
  const removeSlot = (si: number, ki: number) => {
    const slot = session.sections[si]!.slots[ki]!;
    return apply(withSections((secs) => (secs[si]!.slots.splice(ki, 1), secs)), () =>
      showToast(`Removed ${names[slot.exercise]?.name ?? slot.exercise}`, { label: "Undo", run: () => change(store, data.athlete, (md) => {
        const cur = parseProgram(md).sessions.find((x) => x.name === session.name);
        if (!cur) return md;
        const secs = cur.sections.map((x) => ({ ...x, slots: [...x.slots] }));
        secs[si]?.slots.splice(ki, 0, slot);
        return setSession(md, session.name, { ...cur, sections: secs });
      }, onChanged) }));
  };
  const deleteSession = async () => {
    const idx = data.program.sessions.findIndex((s) => s.name === session.name);
    setError(null);
    try {
      await change(store, data.athlete, (md) => setSession(md, session.name, null), onChanged);
      location.hash = "#/splits";
      showToast(`Deleted ${session.name}`, { label: "Undo", run: () => change(store, data.athlete, (md) => {
        let out = setSession(md, null, session);
        for (let n = parseProgram(out).sessions.length - 1; n > idx; n--) out = moveSession(out, session.name, -1);
        return out;
      }, onChanged) });
    } catch (x) {
      setError(x instanceof Error ? x.message : String(x));
    }
  };
  const duplicate = async () => {
    const taken = data.program.sessions.map((s) => s.name.toLowerCase());
    let name = `${session.name} copy`;
    for (let i = 2; taken.includes(name.toLowerCase()); i++) name = `${session.name} copy ${i}`;
    setError(null);
    try {
      await change(store, data.athlete, (md) => setSession(md, null, { ...session, name }), onChanged);
      location.hash = `#/splits/${enc(name)}`;
      showToast(`Duplicated as ${name}`);
    } catch (x) {
      setError(x instanceof Error ? x.message : String(x));
    }
  };
  const renameSection = (si: number) => {
    const next = prompt("Section name", session.sections[si]?.name ?? "")?.trim();
    if (next && !/[|#\n]/.test(next)) void apply(withSections((secs) => ((secs[si]!.name = next), secs)));
  };
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
      {back("#/splits", "All sessions")}
      <section className={c.card} aria-label="Actions" style={block}>
        <div style={{ display: "flex", gap: 10 }}>
          <Button as="a" href={`#/splits/${enc(session.name)}/edit`} size="large" style={{ flex: 1, minHeight: 48 }}>Edit</Button>
          <Button size="large" style={{ flex: 1, minHeight: 48 }} onClick={() => void duplicate()}>Duplicate</Button>
          <Button size="large" style={{ flex: 1, minHeight: 48 }} onClick={() => setConfirm("session")}>Delete</Button>
        </div>
        {error && <p role="alert" style={{ color: "crimson", margin: "8px 0 0" }}>{error}</p>}
      </section>
      {session.description && <section className={c.card} aria-label="Description" style={block}><p style={{ margin: 0, whiteSpace: "pre-wrap" }}>{session.description}</p></section>}
      {!session.sections.length && <p style={{ margin: "10px 2px" }}>No exercises yet.</p>}
      {session.sections.map((sec, si) => (
        <section key={si} aria-label={sec.name || "Exercises"} style={{ display: "flex", flexDirection: "column", gap: 8 }}>
          {sec.name && (
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8 }}>
              <h3 style={{ margin: 0, fontSize: 20 }}>{sec.name}</h3>
              <span style={{ display: "flex", gap: 6 }}>
                <Button size="large" style={{ minHeight: 48 }} aria-label={`Rename section ${sec.name}`} onClick={() => renameSection(si)}>Rename</Button>
                <Button size="large" style={{ minHeight: 48 }} aria-label={`Delete section ${sec.name}`} onClick={() => setConfirm(si)}>Delete</Button>
              </span>
            </div>
          )}
          {sec.slots.map((k, ki) => {
            const nm = names[k.exercise]?.name ?? k.exercise;
            return (
              <article key={ki} className={c.card} aria-label={nm}>
                <div className={c.name} style={{ fontSize: 19 }}>{nm}</div>
                <div style={{ fontSize: 15 }}>{[k.sets, k.rpe && `RPE ${k.rpe}`].filter(Boolean).join(" · ")}</div>
                {k.notes && <div style={{ fontSize: 13, opacity: 0.8 }}>{k.notes}</div>}
                <div style={{ display: "flex", gap: 6, marginTop: 8 }}>
                  <Button size="large" style={{ flex: 1, minWidth: 0, minHeight: 48, padding: 0 }} aria-label={`Move ${nm} up`} disabled={ki === 0} onClick={() => void move(si, ki, -1)}>Up</Button>
                  <Button size="large" style={{ flex: 1, minWidth: 0, minHeight: 48, padding: 0 }} aria-label={`Move ${nm} down`} disabled={ki === sec.slots.length - 1} onClick={() => void move(si, ki, 1)}>Down</Button>
                  <Button as="a" href={`#/splits/${enc(session.name)}/slot/${si}-${ki}`} size="large" style={{ flex: 1, minWidth: 0, minHeight: 48, padding: 0 }} aria-label={`Edit ${nm}`}>Edit</Button>
                  <Button size="large" style={{ flex: 1, minWidth: 0, minHeight: 48, padding: 0 }} aria-label={`Remove ${nm}`} onClick={() => void removeSlot(si, ki)}>Remove</Button>
                </div>
              </article>
            );
          })}
          <Button as="a" href={`#/splits/${enc(session.name)}/slot/new-${si}`} size="large" style={{ minHeight: 48 }}>{sec.name ? `Add exercise to ${sec.name}` : "Add exercise"}</Button>
        </section>
      ))}
      {!session.sections.length && <Button as="a" href={`#/splits/${enc(session.name)}/slot/new-0`} appearance="primary" size="large" style={{ minHeight: 52 }}>Add exercise</Button>}
      <SectionAdd onAdd={(n) => void apply({ ...session, sections: [...session.sections, { name: n, slots: [] }] })} />
      {confirm === "session" && <ConfirmDialog title={`Delete ${session.name}?`} text="The session and its exercises are removed from your split. You can undo this right after." confirm="Delete" danger onCancel={() => setConfirm(null)} onConfirm={() => (setConfirm(null), void deleteSession())} />}
      {typeof confirm === "number" && <ConfirmDialog title={`Delete section ${session.sections[confirm]?.name}?`} text={`Its ${count(session.sections[confirm]?.slots.length ?? 0, "exercise")} will be removed from this session.`} confirm="Delete" danger onCancel={() => setConfirm(null)} onConfirm={() => { const si = confirm; setConfirm(null); void apply(withSections((secs) => (secs.splice(si, 1), secs))); }} />}
    </div>
  );
}

export function SessionDetailPage({ store, revision, session, onChanged }: { store: WritableStore; revision: number; session: string; onChanged: () => void }) {
  return (
    <Gate store={store} revision={revision}>
      {(d) => {
        const s = d.program.sessions.find((x) => x.name === session);
        return (
          <Page title={s?.name ?? "Session"} subtitle={s ? count(slotCount(s), "exercise") : "Not found"}>
            {s ? <SessionDetail data={d} store={store} session={s} onChanged={onChanged} /> : <><a href="#/splits" style={{ display: "inline-flex", minHeight: 48, alignItems: "center", color: "inherit", fontWeight: 600 }}>All sessions</a><p><strong>No such session</strong></p></>}
          </Page>
        );
      }}
    </Gate>
  );
}

// ---------- Slot form (new / edit) ----------

function SlotForm({ data, store, session, at, onChanged }: { data: Data; store: WritableStore; session: ProgramSession; at: { si: number; ki: number | null }; onChanged: () => void }) {
  const existing = at.ki === null ? null : (session.sections[at.si]?.slots[at.ki] ?? null);
  const choices = Object.entries(data.names).filter(([id, e]) => !e.archived || id === existing?.exercise).map(([id, e]) => [id, e.name] as const).sort((a, b) => a[1].localeCompare(b[1]));
  const [slot, setSlot] = useState<Slot>(existing ?? { exercise: choices[0]?.[0] ?? "", sets: "", rpe: "", notes: "" });
  const [si, setSi] = useState(at.si);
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
      {session.sections.some((x) => x.name) && (
        <label style={field}>Section
          <Select aria-label="Section" value={String(si)} onChange={(_, d) => setSi(Number(d.value))} size="large" style={{ width: "100%", minHeight: 48, marginTop: 4 }}>
            {session.sections.map((x, i) => <option key={i} value={i}>{x.name || "No section"}</option>)}
          </Select>
        </label>
      )}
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

// ---------- Edit the split: name, description, rotation ----------

function SplitForm({ data, store, onChanged }: { data: Data; store: WritableStore; onChanged: () => void }) {
  const { program } = data;
  const [title, setTitle] = useState(program.title);
  const [description, setDescription] = useState(program.description);
  const [rotation, setRot] = useState<string[]>(program.rotation);
  const [pick, setPick] = useState(program.sessions[0]?.name ?? "");
  const [error, setError] = useState<string | null>(null);
  const swap = (i: number, d: -1 | 1) => setRot((r) => { const n = [...r]; [n[i], n[i + d]] = [n[i + d]!, n[i]!]; return n; });
  const save = async () => {
    if (!title.trim()) return setError("Name is required");
    if (/[\n|]/.test(title)) return setError("Name can't contain | or line breaks");
    setError(null);
    try {
      await change(store, data.athlete, (md) => setRotation(setSplitInfo(md, title.trim(), description), rotation), onChanged);
      location.hash = "#/splits";
      showToast("Split saved");
    } catch (x) {
      setError(x instanceof Error ? x.message : String(x));
    }
  };
  return (
    <form onSubmit={(ev) => (ev.preventDefault(), void save())} noValidate>
      <label style={field}>Name
        <Input aria-label="Name" aria-invalid={error === "Name is required"} value={title} onChange={(_, d) => setTitle(d.value)} size="large" style={{ width: "100%", minHeight: 48, marginTop: 4 }} />
      </label>
      <label style={field}>Description (optional, markdown)
        <Textarea aria-label="Description" value={description} onChange={(_, d) => setDescription(d.value)} resize="vertical" rows={4} style={{ width: "100%", marginTop: 4 }} />
      </label>
      <p style={{ ...label, textTransform: "uppercase", fontSize: 13, letterSpacing: ".04em" }}>Rotation order</p>
      {!rotation.length && <p style={{ margin: "0 0 8px" }}>No rotation set. Add sessions in the order you train them.</p>}
      <ol aria-label="Rotation" style={{ listStyle: "none", margin: "0 0 10px", padding: 0, display: "flex", flexDirection: "column", gap: 6 }}>
        {rotation.map((r, i) => (
          <li key={i} style={{ display: "flex", alignItems: "center", gap: 6 }}>
            <span style={{ flex: 1, fontWeight: 600 }}>{i + 1}. {r}</span>
            <Button type="button" size="large" style={{ minWidth: 48, minHeight: 48 }} aria-label={`Move ${r} up`} disabled={i === 0} onClick={() => swap(i, -1)}>Up</Button>
            <Button type="button" size="large" style={{ minWidth: 48, minHeight: 48 }} aria-label={`Move ${r} down`} disabled={i === rotation.length - 1} onClick={() => swap(i, 1)}>Down</Button>
            <Button type="button" size="large" style={{ minWidth: 48, minHeight: 48 }} aria-label={`Remove ${r} from rotation`} onClick={() => setRot((x) => x.filter((_, k) => k !== i))}>Remove</Button>
          </li>
        ))}
      </ol>
      {program.sessions.length > 0 && (
        <div style={{ display: "flex", gap: 8, margin: "0 0 14px" }}>
          <Select aria-label="Session to add" value={pick} onChange={(_, d) => setPick(d.value)} size="large" style={{ flex: 1, minHeight: 48 }}>
            {program.sessions.map((s) => <option key={s.name} value={s.name}>{s.name}</option>)}
          </Select>
          <Button type="button" size="large" style={{ minHeight: 48 }} onClick={() => pick && setRot((r) => [...r, pick])}>Add to rotation</Button>
        </div>
      )}
      {error && <p role="alert" style={{ color: "crimson" }}>{error}</p>}
      <div style={{ display: "flex", gap: 14 }}>
        <Button as="a" href="#/splits" size="large" style={{ flex: 1, minHeight: 52 }}>Cancel</Button>
        <Button type="submit" appearance="primary" size="large" style={{ flex: 2, minHeight: 52 }}>Save split</Button>
      </div>
    </form>
  );
}

export function SplitFormPage({ store, revision, onChanged }: { store: WritableStore; revision: number; onChanged: () => void }) {
  return (
    <Page title="Edit split" subtitle="Name, description and rotation">
      <Gate store={store} revision={revision}>{(d) => <SplitForm data={d} store={store} onChanged={onChanged} />}</Gate>
    </Page>
  );
}
