// Exercises: search (names, aliases, equipment, muscles) and multi-select filters in bottom sheets.
// Facets use the free-exercise-db vocabulary; the full library import comes later.
import { useMemo, useState } from "react";
import { Button, Checkbox, Input } from "@fluentui/react-components";
import exercises from "../exercises.json";
import type { WritableStore } from "../lib/store/fs-store";
import type { ExerciseDisplay, Logs } from "../lib/types";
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
const all: Entry[] = Object.entries(exercises as Record<string, ExerciseDisplay>).map(([id, e]) => ({ id, e })).sort((a, b) => a.e.name.localeCompare(b.e.name));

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

function List({ logged }: { logged: (id: string) => number }) {
  const c = useCards();
  const [query, setQuery] = useState("");
  const [picked, setPicked] = useState<Record<Facet, string[]>>({ equipment: [], muscle: [], type: [], level: [] });
  const [open, setOpen] = useState<Facet | null>(null);

  const q = query.trim().toLowerCase();
  const passes = (x: Entry, skip?: Facet) => (!q || matchesText(x, q)) && FACETS.every((f) => f.id === skip || !picked[f.id].length || f.values(x.e).some((v) => picked[f.id].includes(v)));
  const shown = useMemo(() => all.filter((x) => passes(x)), [q, picked]); // eslint-disable-line react-hooks/exhaustive-deps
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
      <Input type="search" aria-label="Search exercises" placeholder="Search exercises" value={query} onChange={(_, d) => setQuery(d.value)} size="large" style={{ width: "100%", minHeight: 52 }} />
      <div style={{ display: "flex", gap: 8, overflowX: "auto", padding: "10px 0" }}>
        {FACETS.map((f) => (
          <Button key={f.id} size="large" shape="circular" appearance={picked[f.id].length ? "primary" : "secondary"} style={{ flex: "none", minHeight: 48 }} aria-haspopup="dialog" onClick={() => setOpen(f.id)}>
            {f.label}{picked[f.id].length ? ` (${picked[f.id].length})` : ""}
          </Button>
        ))}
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
                <div className={c.name} style={{ fontSize: 19 }}>{e.name}</div>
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
        {({ logs }) => <List logged={(id) => Object.values(logs).filter((l) => l.actual.some((a) => a.exercise === id)).length} />}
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

export function ExerciseDetail({ store, revision, id }: { store: WritableStore; revision: number; id: string }) {
  const c = useCards();
  const e = (exercises as Record<string, ExerciseDisplay>)[id];
  const block = { display: "block", margin: "0 0 8px" } as const;
  const label = { margin: "0 0 4px", fontWeight: 700 } as const;
  return (
    <Page title={e?.name ?? "Exercise"} subtitle={e ? [e.equipment, ...(e.primaryMuscles ?? [])].filter(Boolean).join(" · ") : "Not found"}>
      <a href="#/exercises" style={{ display: "inline-flex", alignItems: "center", minHeight: 48, color: "inherit", fontWeight: 600 }}>All exercises</a>
      {!e ? (
        <section className={c.card} aria-label="Not found"><strong>No such exercise</strong><p style={{ margin: "6px 0 0" }}>It may have been removed from your list.</p></section>
      ) : (
        <Loaded store={store} revision={revision}>
          {({ logs }) => {
            const days = history(logs, id);
            const recent = [...days].reverse();
            const best = days.length ? days.reduce((a, b) => (better(a.top, b.top) ? b : a)) : null;
            return (
              <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                <section className={c.card} aria-label="Details" style={block}>
                  <p style={label}>Details</p>
                  <div>{[e.kit, e.side && `Report each side (${e.side})`].filter(Boolean).join(" · ") || "No equipment notes"}</div>
                  <div>Equipment: {e.equipment ?? "unknown"} · Muscles: {(e.primaryMuscles ?? []).join(", ") || "unknown"}</div>
                  <div>Type: {e.mechanic ?? "unknown"} · Level: {e.level ?? "unknown"}</div>
                  <div>Also called: {(e.aliases ?? []).join(", ") || "no aliases"}</div>
                </section>
                <section className={c.card} aria-label="Instructions" style={block}>
                  <p style={label}>Instructions and form cues</p>
                  <p style={{ margin: 0 }}>No instructions yet. They arrive with the exercise library import.</p>
                </section>
                <section className={c.card} aria-label="References" style={block}>
                  <p style={label}>References and form links</p>
                  <p style={{ margin: 0 }}>No links saved for this exercise.</p>
                </section>
                <section className={c.card} aria-label="Your history" style={block}>
                  <p style={label}>Your history</p>
                  {best ? (
                    <>
                      <div>Best set: <strong>{best.top.load} × {best.top.reps}</strong> on {best.date}</div>
                      <div>Recent top weights: {recent.slice(0, 5).map((d) => d.top.load).join(", ")} kg</div>
                      <ul style={{ margin: "8px 0 0", paddingLeft: 20 }}>
                        {recent.slice(0, 5).map((d) => <li key={d.date}>{d.date}: {d.sets.map((s) => `${s.load}×${s.reps}`).join(", ")}</li>)}
                      </ul>
                    </>
                  ) : <p style={{ margin: 0 }}>Not logged yet.</p>}
                </section>
                <section className={c.card} aria-label="Progress" style={block}>
                  <p style={label}>Top set over time</p>
                  <Progress points={days.map((d) => ({ date: d.date, w: num(d.top.load) }))} />
                </section>
              </div>
            );
          }}
        </Loaded>
      )}
    </Page>
  );
}
