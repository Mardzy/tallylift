// Exercises: search (names, aliases, equipment, muscles) and multi-select filters in bottom sheets.
// Facets use the free-exercise-db vocabulary; the full library import comes later.
import { useMemo, useState } from "react";
import { Button, Checkbox, Input, Select, Textarea } from "@fluentui/react-components";
import type { WritableStore } from "../lib/store/fs-store";
import { EQUIPMENT, LEVELS, MECHANICS, MUSCLES, emptyForm, formFrom, validateExercise, type ExerciseForm } from "../lib/exercise-edit";
import type { ExerciseDisplay, ExerciseNames, Logs } from "../lib/types";
import ConfirmDialog from "./ConfirmDialog";
import { showToast } from "./toast";
import Page, { useCards } from "./Page";
import { Loaded } from "./Screens";
import { useSettings } from "./settings";

type Facet = "equipment" | "muscle" | "type" | "level";
const FACETS: { id: Facet; label: string; values: (e: ExerciseDisplay) => string[] }[] = [
  { id: "equipment", label: "Equipment", values: (e) => (e.equipment ? [e.equipment] : []) },
  { id: "muscle", label: "Muscle", values: (e) => e.primaryMuscles ?? [] },
  { id: "type", label: "Type", values: (e) => (e.mechanic ? [e.mechanic] : []) },
  { id: "level", label: "Level", values: (e) => (e.level ? [e.level] : []) },
];
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

type Entry = { id: string; e: ExerciseDisplay };
const entriesOf = (names: ExerciseNames): Entry[] => Object.entries(names).map(([id, e]) => ({ id, e })).sort((a, b) => a.e.name.localeCompare(b.e.name));

const matchesText = ({ id, e }: Entry, q: string) =>
  [id, e.name, e.kit, e.equipment, ...(e.aliases ?? []), ...(e.primaryMuscles ?? [])].some((t) => t?.toLowerCase().includes(q));

function Sheet({ title, options, selected, count, onToggle, onClear, onClose }: {
  title: string; options: [string, number][]; selected: string[]; count: number;
  onToggle: (v: string) => void; onClear: () => void; onClose: () => void;
}) {
  const { leftHanded } = useSettings();
  return (
    <div style={{ position: "fixed", inset: 0, zIndex: 70 }}>
      <div onClick={onClose} style={{ position: "absolute", inset: 0, background: "rgba(0,0,0,.5)" }} />
      <div role="dialog" aria-label={`${title} filter`} aria-modal="true" style={{ position: "absolute", left: 0, right: 0, bottom: 0, maxHeight: "75vh", overflowY: "auto", background: "var(--colorNeutralBackground1, #fff)", color: "var(--colorNeutralForeground1, #111)", borderRadius: "16px 16px 0 0", padding: "16px 16px calc(16px + env(safe-area-inset-bottom))" }}>
        <strong style={{ fontSize: 20 }}>{title}</strong>
        <div style={{ margin: "8px 0" }}>
          {options.map(([v, n]) => (
            <div key={v} style={{ minHeight: 48, display: "flex", alignItems: "center" }}>
              <Checkbox checked={selected.includes(v)} onChange={() => onToggle(v)} label={`${cap(v)} (${n})`} style={{ minHeight: 48 }} />
            </div>
          ))}
        </div>
        <div style={{ display: "flex", gap: 14, flexDirection: leftHanded ? "row-reverse" : "row" }}>
          <Button size="large" style={{ flex: 1, minHeight: 52 }} onClick={onClear}>Clear</Button>
          <Button appearance="primary" size="large" style={{ flex: 2, minHeight: 52 }} onClick={onClose}>Show {count} {count === 1 ? "result" : "results"}</Button>
        </div>
      </div>
    </div>
  );
}

function List({ logged, names }: { logged: (id: string) => number; names: ExerciseNames }) {
  const c = useCards();
  const [archived, setArchived] = useState(false);
  const everything = useMemo(() => entriesOf(names), [names]);
  const all = useMemo(() => everything.filter((x) => archived || !x.e.archived), [everything, archived]);
  const archivedCount = everything.filter((x) => x.e.archived).length;
  const [query, setQuery] = useState("");
  const [picked, setPicked] = useState<Record<Facet, string[]>>({ equipment: [], muscle: [], type: [], level: [] });
  const [open, setOpen] = useState<Facet | null>(null);

  const q = query.trim().toLowerCase();
  const passes = (x: Entry, skip?: Facet) => (!q || matchesText(x, q)) && FACETS.every((f) => f.id === skip || !picked[f.id].length || f.values(x.e).some((v) => picked[f.id].includes(v)));
  const shown = useMemo(() => all.filter((x) => passes(x)), [all, q, picked]); // eslint-disable-line react-hooks/exhaustive-deps
  const active = FACETS.flatMap((f) => picked[f.id].map((v) => ({ f, v })));
  const toggle = (f: Facet, v: string) => setPicked((p) => ({ ...p, [f]: p[f].includes(v) ? p[f].filter((x) => x !== v) : [...p[f], v] }));
  const clearAll = () => (setQuery(""), setPicked({ equipment: [], muscle: [], type: [], level: [] }));
  const sheet = FACETS.find((f) => f.id === open);
  const options = (f: (typeof FACETS)[number]): [string, number][] => {
    const counts = new Map<string, number>();
    for (const x of all.filter((y) => passes(y, f.id))) for (const v of f.values(x.e)) counts.set(v, (counts.get(v) ?? 0) + 1);
    for (const v of picked[f.id]) if (!counts.has(v)) counts.set(v, 0);
    return [...counts].sort((a, b) => a[0].localeCompare(b[0]));
  };

  return (
    <>
      <Button as="a" href="#/exercises/new" appearance="primary" size="large" style={{ width: "100%", minHeight: 52, marginBottom: 10 }}>Add exercise</Button>
      <Input type="search" aria-label="Search exercises" placeholder="Search exercises" value={query} onChange={(_, d) => setQuery(d.value)} size="large" style={{ width: "100%", minHeight: 52 }} />
      <div style={{ display: "flex", gap: 8, overflowX: "auto", padding: "10px 0" }}>
        {FACETS.map((f) => (
          <Button key={f.id} size="large" shape="circular" appearance={picked[f.id].length ? "primary" : "secondary"} style={{ flex: "none", minHeight: 48 }} aria-haspopup="dialog" onClick={() => setOpen(f.id)}>
            {f.label}{picked[f.id].length ? ` (${picked[f.id].length})` : ""}
          </Button>
        ))}
        {archivedCount > 0 && (
          <Button size="large" shape="circular" appearance={archived ? "primary" : "secondary"} aria-pressed={archived} style={{ flex: "none", minHeight: 48 }} onClick={() => setArchived((a) => !a)}>Archived ({archivedCount})</Button>
        )}
      </div>
      {active.length > 0 && (
        <div style={{ display: "flex", flexWrap: "wrap", gap: 8, marginBottom: 8 }} aria-label="Active filters">
          {active.map(({ f, v }) => (
            <Button key={f.id + v} size="large" shape="circular" aria-label={`Remove filter ${cap(v)}`} style={{ minHeight: 48 }} onClick={() => toggle(f.id, v)}>{cap(v)} ×</Button>
          ))}
          <Button size="large" appearance="subtle" style={{ minHeight: 48 }} onClick={clearAll}>Clear all</Button>
        </div>
      )}
      <div role="status" style={{ margin: "4px 2px 10px", fontSize: 14, opacity: 0.8 }}>{shown.length} of {all.length} exercises</div>
      {shown.length === 0 ? (
        <section className={c.card} aria-label="No results">
          <strong>No exercises match</strong>
          <p style={{ margin: "6px 0 10px" }}>Try a different search or remove a filter.</p>
          <Button size="large" style={{ minHeight: 48 }} onClick={clearAll}>Clear search and filters</Button>
        </section>
      ) : (
        <ul style={{ display: "flex", flexDirection: "column", gap: 8, listStyle: "none", margin: 0, padding: 0 }}>
          {shown.map(({ id, e }) => (
            <li key={id} className={c.card} style={{ padding: 0 }}>
              <a href={`#/exercises/${encodeURIComponent(id)}`} aria-label={`Open ${e.name}`} style={{ display: "block", minHeight: 56, padding: "10px 14px", color: "inherit", textDecoration: "none" }}>
                <div className={c.name} style={{ fontSize: 19 }}>{e.name}{e.archived ? " (archived)" : ""}</div>
                <div style={{ fontSize: 13, opacity: 0.75 }}>
                  {[e.kit, e.side, [e.equipment, ...(e.primaryMuscles ?? [])].filter(Boolean).join(", "), `logged on ${logged(id)} ${logged(id) === 1 ? "day" : "days"}`].filter(Boolean).join(" · ")}
                </div>
              </a>
            </li>
          ))}
        </ul>
      )}
      {sheet && (
        <Sheet title={sheet.label} options={options(sheet)} selected={picked[sheet.id]} count={shown.length} onToggle={(v) => toggle(sheet.id, v)} onClear={() => setPicked((p) => ({ ...p, [sheet.id]: [] }))} onClose={() => setOpen(null)} />
      )}
    </>
  );
}

export default function Exercises({ store, revision }: { store: WritableStore; revision: number }) {
  return (
    <Page title="Exercises" subtitle="Your exercise list" lead="Search by name, alias, equipment or muscle. Adding your own comes later.">
      <Loaded store={store} revision={revision}>
        {({ logs, names }) => <List names={names} logged={(id) => Object.values(logs).filter((l) => l.actual.some((a) => a.exercise === id)).length} />}
      </Loaded>
    </Page>
  );
}

const num = (load: string) => parseFloat(load.replace(/^BW\s*\+?/i, "")) || 0;

const reps = (r: string) => Number(r.replace("+", "")) || 0;
const better = (a: { load: string; reps: string }, b: { load: string; reps: string }) => num(b.load) > num(a.load) || (num(b.load) === num(a.load) && reps(b.reps) > reps(a.reps));

/** One exercise's logged days, oldest first, with its top set (heaviest, then most reps). */
function history(logs: Logs, id: string) {
  return Object.keys(logs).sort().flatMap((date) => {
    const sets = (logs[date]?.actual ?? []).filter((a) => a.exercise === id).flatMap((a) => a.sets);
    if (!sets.length) return [];
    const top = sets.reduce((a, b) => (better(a, b) ? b : a));
    return [{ date, sets, top }];
  });
}

function Progress({ points }: { points: { date: string; w: number }[] }) {
  if (points.length < 2) return <p style={{ margin: "4px 0" }}>Not enough history yet. Log this exercise on two days to see a trend.</p>;
  const [W, H, P] = [300, 90, 8];
  const ws = points.map((p) => p.w);
  const [lo, hi] = [Math.min(...ws), Math.max(...ws)];
  const x = (i: number) => P + (i * (W - 2 * P)) / (points.length - 1);
  const y = (w: number) => (hi === lo ? H / 2 : H - P - ((w - lo) * (H - 2 * P)) / (hi - lo));
  return (
    <svg role="img" aria-label={`Top set weight over time, from ${points[0]?.w} to ${points.at(-1)?.w} kg`} viewBox={`0 0 ${W} ${H}`} style={{ width: "100%", height: "auto" }}>
      <polyline fill="none" strokeWidth="3" style={{ stroke: "var(--colorBrandBackground, #d7262d)" }} points={points.map((p, i) => `${x(i)},${y(p.w)}`).join(" ")} />
      {points.map((p, i) => <circle key={p.date} cx={x(i)} cy={y(p.w)} r="4" style={{ fill: "var(--colorBrandBackground, #d7262d)" }} />)}
    </svg>
  );
}

const block = { display: "block", margin: "0 0 8px" } as const;
const label = { margin: "0 0 4px", fontWeight: 700 } as const;
const usedIn = (logs: Logs, id: string) => Object.values(logs).filter((l) => l.plan.some((p) => p.exercise === id) || l.actual.some((a) => a.exercise === id)).length;

function Detail({ id, e, logs, store, onChanged }: { id: string; e: ExerciseDisplay; logs: Logs; store: WritableStore; onChanged: () => void }) {
  const c = useCards();
  const [confirm, setConfirm] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const days = history(logs, id);
  const recent = [...days].reverse();
  const best = days.length ? days.reduce((a, b) => (better(a.top, b.top) ? b : a)) : null;
  const used = usedIn(logs, id);
  const write = async (job: () => Promise<void>) => {
    setError(null);
    try {
      await job();
      onChanged();
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    }
  };
  const archive = (on: boolean) =>
    write(async () => {
      await store.saveExercise(id, { ...e, archived: on });
      showToast(on ? `Archived ${e.name}` : `Restored ${e.name}`, { label: "Undo", run: () => store.saveExercise(id, e).then(onChanged) });
    });
  const remove = () =>
    write(async () => {
      await store.removeExercise(id);
      location.hash = "#/exercises";
      showToast(`Deleted ${e.name}`, { label: "Undo", run: () => store.saveExercise(id, e).then(onChanged) });
    });
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
      <section className={c.card} aria-label="Actions" style={block}>
        <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
          <Button as="a" href={`#/exercises/${encodeURIComponent(id)}/edit`} size="large" style={{ minHeight: 48, flex: 1 }}>Edit</Button>
          <Button size="large" style={{ minHeight: 48, flex: 1 }} onClick={() => void archive(!e.archived)}>{e.archived ? "Restore" : "Archive"}</Button>
          <Button size="large" style={{ minHeight: 48, flex: 1 }} disabled={!e.custom || used > 0} onClick={() => setConfirm(true)}>Delete</Button>
        </div>
        <p style={{ margin: "8px 0 0", fontSize: 13, opacity: 0.8 }}>
          {!e.custom ? "Built-in exercises can be archived but not deleted." : used > 0 ? `Used on ${used} ${used === 1 ? "day" : "days"}, so it can only be archived.` : "Not used anywhere, so it can be deleted."}
        </p>
        {e.archived && <p style={{ margin: "6px 0 0" }}><strong>Archived</strong>: hidden from pickers; old logs still show it.</p>}
        {error && <p role="alert" style={{ color: "crimson", margin: "6px 0 0" }}>{error}</p>}
      </section>
      <section className={c.card} aria-label="Details" style={block}>
        <p style={label}>Details</p>
        <div>{[e.kit, e.side && `Report each side (${e.side})`].filter(Boolean).join(" · ") || "No equipment notes"}</div>
        <div>Equipment: {e.equipment ?? "unknown"} · Muscles: {(e.primaryMuscles ?? []).join(", ") || "unknown"}</div>
        <div>Type: {e.mechanic ?? "unknown"} · Level: {e.level ?? "unknown"}</div>
        <div>Also called: {(e.aliases ?? []).join(", ") || "no aliases"}</div>
        {e.description && <p style={{ margin: "8px 0 0", whiteSpace: "pre-wrap" }}>{e.description}</p>}
      </section>
      <section className={c.card} aria-label="Instructions" style={block}>
        <p style={label}>Instructions and form cues</p>
        {e.cues?.length ? <ul style={{ margin: 0, paddingLeft: 20 }}>{e.cues.map((q, i) => <li key={i}>{q}</li>)}</ul> : <p style={{ margin: 0 }}>No instructions yet. Add form cues with Edit.</p>}
      </section>
      <section className={c.card} aria-label="References" style={block}>
        <p style={label}>References and form links</p>
        {e.links?.length ? (
          <ul style={{ margin: 0, paddingLeft: 20 }}>{e.links.map((l, i) => <li key={i} style={{ minHeight: 32 }}><a href={l.url} target="_blank" rel="noreferrer noopener">{l.title}</a></li>)}</ul>
        ) : <p style={{ margin: 0 }}>No links saved for this exercise.</p>}
      </section>
      <section className={c.card} aria-label="Your history" style={block}>
        <p style={label}>Your history</p>
        {best ? (
          <>
            <div>Best set: <strong>{best.top.load} × {best.top.reps}</strong> on {best.date}</div>
            <div>Recent top weights: {recent.slice(0, 5).map((d) => d.top.load).join(", ")} kg</div>
            <ul style={{ margin: "8px 0 0", paddingLeft: 20 }}>
              {recent.slice(0, 5).map((d) => <li key={d.date}>{d.date}: {d.sets.map((x) => `${x.load}×${x.reps}`).join(", ")}</li>)}
            </ul>
          </>
        ) : <p style={{ margin: 0 }}>Not logged yet.</p>}
      </section>
      <section className={c.card} aria-label="Progress" style={block}>
        <p style={label}>Top set over time</p>
        <Progress points={days.map((d) => ({ date: d.date, w: num(d.top.load) }))} />
      </section>
      {confirm && <ConfirmDialog title={`Delete ${e.name}?`} text="It is removed from your exercise list. You can undo this right after." confirm="Delete" danger onCancel={() => setConfirm(false)} onConfirm={() => (setConfirm(false), void remove())} />}
    </div>
  );
}

export function ExerciseDetail({ store, revision, id, onChanged }: { store: WritableStore; revision: number; id: string; onChanged: () => void }) {
  return (
    <Loaded store={store} revision={revision}>
      {({ logs, names }) => {
        const e = names[id];
        return (
          <Page title={e?.name ?? "Exercise"} subtitle={e ? [e.equipment, ...(e.primaryMuscles ?? [])].filter(Boolean).join(" · ") : "Not found"}>
            <a href="#/exercises" style={{ display: "inline-flex", alignItems: "center", minHeight: 48, color: "inherit", fontWeight: 600 }}>All exercises</a>
            {e ? <Detail id={id} e={e} logs={logs} store={store} onChanged={onChanged} /> : (
              <section style={block} aria-label="Not found"><strong>No such exercise</strong><p style={{ margin: "6px 0 0" }}>It may have been removed from your list.</p></section>
            )}
          </Page>
        );
      }}
    </Loaded>
  );
}

const field = { display: "block", margin: "0 0 14px", fontSize: 13, fontWeight: 600, textTransform: "uppercase", letterSpacing: ".04em" } as const;
const err = { color: "crimson", fontSize: 14, margin: "4px 0 0", textTransform: "none", fontWeight: 400 } as const;

function FormFields({ initial, taken, submit, cancelHref, verb }: { initial: ExerciseForm; taken: Set<string>; submit: (e: ExerciseDisplay, form: ExerciseForm) => Promise<void>; cancelHref: string; verb: string }) {
  const [f, setF] = useState(initial);
  const [errors, setErrors] = useState<Partial<Record<keyof ExerciseForm, string>>>({});
  const [failure, setFailure] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const set = (k: keyof ExerciseForm) => (v: string) => setF((x) => ({ ...x, [k]: v }));
  const select = (k: keyof ExerciseForm, label: string, values: readonly string[]) => (
    <label style={field}>{label}
      <Select aria-label={label} value={f[k]} onChange={(_, d) => set(k)(d.value)} size="large" style={{ width: "100%", minHeight: 48, marginTop: 4 }}>{values.map((v) => <option key={v}>{v}</option>)}</Select>
    </label>
  );
  const onSave = async () => {
    const { errors: errs, value } = validateExercise(f, taken);
    setErrors(errs);
    setFailure(null);
    if (!value) return;
    setBusy(true);
    try {
      await submit(value, f);
    } catch (e) {
      setFailure(e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(false);
    }
  };
  return (
    <form onSubmit={(ev) => (ev.preventDefault(), void onSave())} noValidate>
      <label style={field}>Name
        <Input aria-label="Name" aria-invalid={!!errors.name} value={f.name} onChange={(_, d) => set("name")(d.value)} size="large" style={{ width: "100%", minHeight: 48, marginTop: 4 }} />
        {errors.name && <p role="alert" style={err}>{errors.name}</p>}
      </label>
      {select("equipment", "Equipment", EQUIPMENT)}
      {select("muscle", "Muscle", MUSCLES)}
      {select("mechanic", "Type", MECHANICS)}
      {select("level", "Level", LEVELS)}
      <label style={field}>Equipment line (grip, attachment)
        <Input aria-label="Equipment line" value={f.kit} onChange={(_, d) => set("kit")(d.value)} size="large" style={{ width: "100%", minHeight: 48, marginTop: 4 }} />
        {errors.kit && <p role="alert" style={err}>{errors.kit}</p>}
      </label>
      <div style={field}>
        <Checkbox label="Report each side separately (L/R)" checked={f.side === "L/R"} onChange={(_, d) => set("side")(d.checked ? "L/R" : "")} style={{ minHeight: 48 }} />
      </div>
      <label style={field}>Also called (comma separated)
        <Input aria-label="Aliases" value={f.aliases} onChange={(_, d) => set("aliases")(d.value)} size="large" style={{ width: "100%", minHeight: 48, marginTop: 4 }} />
        {errors.aliases && <p role="alert" style={err}>{errors.aliases}</p>}
      </label>
      <label style={field}>Description (optional, markdown)
        <Textarea aria-label="Description" value={f.description} onChange={(_, d) => set("description")(d.value)} resize="vertical" style={{ width: "100%", marginTop: 4 }} rows={3} />
      </label>
      <label style={field}>Form cues (one per line)
        <Textarea aria-label="Form cues" value={f.cues} onChange={(_, d) => set("cues")(d.value)} resize="vertical" style={{ width: "100%", marginTop: 4 }} rows={3} />
      </label>
      <label style={field}>Form links (one per line: Title | https://...)
        <Textarea aria-label="Form links" value={f.links} onChange={(_, d) => set("links")(d.value)} resize="vertical" style={{ width: "100%", marginTop: 4 }} rows={3} />
        {errors.links && <p role="alert" style={err}>{errors.links}</p>}
      </label>
      {failure && <p role="alert" style={{ color: "crimson" }}>Not saved: {failure}</p>}
      <div style={{ display: "flex", gap: 14 }}>
        <Button as="a" href={cancelHref} size="large" style={{ flex: 1, minHeight: 52 }}>Cancel</Button>
        <Button type="submit" appearance="primary" size="large" disabled={busy} style={{ flex: 2, minHeight: 52 }}>{busy ? "Saving…" : verb}</Button>
      </div>
    </form>
  );
}

/** `id` null: a new exercise. */
export function ExerciseFormPage({ store, revision, id, onChanged }: { store: WritableStore; revision: number; id: string | null; onChanged: () => void }) {
  return (
    <Page title={id ? "Edit exercise" : "Add exercise"} subtitle={id ?? "Custom exercise"}>
      <Loaded store={store} revision={revision}>
        {({ names }) => {
          const existing = id ? names[id] : undefined;
          if (id && !existing) return <p role="alert">No such exercise.</p>;
          const taken = new Set(Object.entries(names).flatMap(([k, v]) => (k === id ? [] : [k.toLowerCase(), v.name.toLowerCase()])));
          return (
            <FormFields
              key={id ?? "new"}
              initial={existing ? formFrom(existing) : emptyForm()}
              taken={taken}
              verb={id ? "Save changes" : "Add exercise"}
              cancelHref={id ? `#/exercises/${encodeURIComponent(id)}` : "#/exercises"}
              submit={async (value) => {
                const key = id ?? value.name;
                if (id && existing) {
                  // Renaming keeps the old name searchable as an alias; log names (ids) never change.
                  const old = existing.name;
                  const given = value.aliases ?? [];
                  const aliases = value.name !== old && !given.includes(old) ? [...given, old] : given;
                  const next = { ...existing, ...value, aliases };
                  delete next.description;
                  delete next.cues;
                  delete next.links;
                  await store.saveExercise(key, { ...next, ...(value.description ? { description: value.description } : {}), ...(value.cues ? { cues: value.cues } : {}), ...(value.links ? { links: value.links } : {}) });
                } else await store.saveExercise(key, { ...value, custom: true });
                onChanged();
                location.hash = `#/exercises/${encodeURIComponent(key)}`;
                showToast(id ? `Saved ${value.name}` : `Added ${value.name}`);
              }}
            />
          );
        }}
      </Loaded>
    </Page>
  );
}
