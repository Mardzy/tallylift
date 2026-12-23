// Splits and sessions: the sessions of your split, their exercise slots, in program.md.
import IconButton from "./components/IconButton";
import { useEffect, useState, type ReactNode } from "react";
import { Button, Input, Select, Textarea } from "@fluentui/react-components";
import { parseProgram, setSession, moveSession, validateSession, validateSlot, type Program, type ProgramSession, type Slot } from "../lib/program";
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
    <Page title={session ? "Edit session" : "Add session"}>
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

// ---------- Session detail: the ordered exercise slots ----------

function SessionDetail({ data, store, session, onChanged }: { data: Data; store: WritableStore; session: ProgramSession; onChanged: () => void }) {
  const c = useCards();
  const [confirm, setConfirm] = useState(false);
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
  // A session is one ordered list. Headings already in the file are kept, but not shown.
  const flat = session.sections.flatMap((x, si) => x.slots.map((slot, ki) => ({ si, ki, slot })));
  const move = (n: number, d: -1 | 1) => {
    const a = flat[n]!, b = flat[n + d]!;
    return apply(withSections((secs) => { secs[a.si]!.slots[a.ki] = b.slot; secs[b.si]!.slots[b.ki] = a.slot; return secs; }));
  };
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
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
      {back("#/splits", "All sessions")}
      <section className={c.card} aria-label="Actions" style={block}>
        <div style={{ display: "flex", gap: 10 }}>
          <IconButton kind="pencil" label="Edit session" href={`#/splits/${enc(session.name)}/edit`} />
          <Button size="large" style={{ flex: 1, minHeight: 48 }} onClick={() => void duplicate()}>Duplicate</Button>
          <IconButton kind="trash" label="Delete session" onClick={() => setConfirm(true)} />
        </div>
        {error && <p role="alert" style={{ color: "crimson", margin: "8px 0 0" }}>{error}</p>}
      </section>
      {session.description && <section className={c.card} aria-label="Description" style={block}><p style={{ margin: 0, whiteSpace: "pre-wrap" }}>{session.description}</p></section>}
      {!flat.length && <p style={{ margin: "10px 2px" }}>No exercises yet. Tap the + button to add your first exercise.</p>}
      {flat.map(({ si, ki, slot: k }, n) => {
        const nm = names[k.exercise]?.name ?? k.exercise;
        return (
          <article key={n} className={c.card} aria-label={nm}>
            <div style={{ display: "flex", alignItems: "center", gap: 2 }}><a href={`#/splits/${enc(session.name)}/slot/${si}-${ki}`} className={c.name} style={{ fontSize: 19, color: "inherit", textDecoration: "none" }}>{nm}</a><IconButton kind="pencil" label={`Edit ${nm}`} href={`#/splits/${enc(session.name)}/slot/${si}-${ki}`} /></div>
            <div style={{ fontSize: 15 }}>{[k.sets, k.rpe && `RPE ${k.rpe}`].filter(Boolean).join(" · ")}</div>
            {k.notes && <div style={{ fontSize: 13, opacity: 0.8 }}>{k.notes}</div>}
            <div style={{ display: "flex", gap: 6, marginTop: 8 }}>
              <Button size="large" style={{ flex: 1, minWidth: 0, minHeight: 48, padding: 0 }} aria-label={`Move ${nm} up`} disabled={n === 0} onClick={() => void move(n, -1)}>Up</Button>
              <Button size="large" style={{ flex: 1, minWidth: 0, minHeight: 48, padding: 0 }} aria-label={`Move ${nm} down`} disabled={n === flat.length - 1} onClick={() => void move(n, 1)}>Down</Button>
              <IconButton kind="trash" label={`Remove ${nm}`} onClick={() => void removeSlot(si, ki)} />
            </div>
          </article>
        );
      })}
      {confirm && <ConfirmDialog title={`Delete ${session.name}?`} text="The session and its exercises are removed from your split. You can undo this right after." confirm="Delete" danger onCancel={() => setConfirm(false)} onConfirm={() => (setConfirm(false), void deleteSession())} />}
    </div>
  );
}

export function SessionDetailPage({ store, revision, session, onChanged }: { store: WritableStore; revision: number; session: string; onChanged: () => void }) {
  return (
    <Gate store={store} revision={revision}>
      {(d) => {
        const s = d.program.sessions.find((x) => x.name === session);
        return (
          <Page title={s?.name ?? "Session"} subtitle={s ? count(slotCount(s), "exercise") : "Not found"} {...(s ? { add: { href: `#/splits/${enc(s.name)}/slot/new-${Math.max(0, s.sections.length - 1)}`, label: "Add exercise" } } : {})}>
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
