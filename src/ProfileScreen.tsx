// Profile: age, height, units, goals and dated bodyweight entries, written to profile.md (app block only).
import { useEffect, useState } from "react";
import { Button, Input, Textarea } from "@fluentui/react-components";
import { fromCm, fromKg, parseProfile, setProfile, toKg, validateProfileFields, validateWeight, type Profile as ProfileData, type Units } from "../lib/profile";
import type { WritableStore } from "../lib/store/fs-store";
import ConfirmDialog from "./ConfirmDialog";
import Page, { AddButton, useCards } from "./Page";
import { useSettings } from "./settings";
import { showToast } from "./toast";

const field = { display: "block", margin: "0 0 14px", fontSize: 13, fontWeight: 600, textTransform: "uppercase", letterSpacing: ".04em" } as const;
const err = { color: "crimson", fontSize: 14, margin: "4px 0 0", textTransform: "none", fontWeight: 400 } as const;
const today = () => new Date().toISOString().slice(0, 10);
const unitW = (u: Units) => (u === "metric" ? "kg" : "lb");
const unitH = (u: Units) => (u === "metric" ? "cm" : "in");

interface Loaded { athlete: string; profile: ProfileData }

function useProfile(store: WritableStore, revision: number): Loaded | { error: string } | null {
  const [s, setS] = useState<Loaded | { error: string } | null>(null);
  useEffect(() => {
    let on = true;
    (async () => {
      const athlete = await store.defaultAthlete();
      return { athlete, profile: parseProfile(await store.readProfileMd(athlete)) };
    })().then((d) => on && setS(d), (e: unknown) => on && setS({ error: e instanceof Error ? e.message : String(e) }));
    return () => { on = false; };
  }, [store, revision]);
  return s;
}

export function ProfileDetails({ store, revision, onChanged }: { store: WritableStore; revision: number; onChanged: () => void }) {
  const c = useCards();
  const { leftHanded } = useSettings();
  const d = useProfile(store, revision);
  const [confirm, setConfirm] = useState<string | null>(null);
  if (!d) return <p style={{ margin: "18px 2px" }}>Loading…</p>;
  if ("error" in d) return <p role="alert">Couldn't read your data: {d.error}</p>;
  const { athlete, profile: p } = d;
  const save = (next: ProfileData) => store.updateProfile(athlete, (md) => setProfile(md, next)).then(onChanged);
  const removeWeight = async (date: string) => {
    const gone = p.weights.find((w) => w.date === date);
    await save({ ...p, weights: p.weights.filter((w) => w.date !== date) });
    if (gone) showToast(`Deleted ${date}`, { label: "Undo", run: async () => {
      await store.updateProfile(athlete, (md) => { const cur = parseProfile(md); return setProfile(md, { ...cur, weights: [...cur.weights.filter((w) => w.date !== date), gone] }); });
      onChanged();
    } });
  };
  return (
    <>
      <section className={c.card} aria-label="About you">
        <strong>About you</strong>
        <dl style={{ margin: "6px 0 10px" }}>
          <dt>Age</dt><dd style={{ margin: "0 0 4px" }}>{p.age ?? "Not set"}</dd>
          <dt>Height</dt><dd style={{ margin: "0 0 4px" }}>{p.heightCm ? `${fromCm(p.heightCm, p.units)} ${unitH(p.units)}` : "Not set"}</dd>
          <dt>Units</dt><dd style={{ margin: "0 0 4px" }}>{p.units === "metric" ? "Metric (kg, cm)" : "Imperial (lb, in)"}</dd>
          <dt>Goals</dt>
          <dd style={{ margin: 0 }}>{p.goals.length ? <ul style={{ margin: 0, paddingLeft: 18 }}>{p.goals.map((g) => <li key={g}>{g}</li>)}</ul> : "None yet"}</dd>
        </dl>
        <Button as="a" href="#/profile/edit" size="large" style={{ minHeight: 48 }}>Edit profile</Button>
      </section>
      <section className={c.card} aria-label="Bodyweight">
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12, flexDirection: leftHanded ? "row-reverse" : "row" }}>
          <strong>Bodyweight</strong>
          <AddButton href="#/profile/weight/new" label="Add bodyweight" />
        </div>
        {!p.weights.length && <p style={{ margin: "6px 0" }}>No entries yet.</p>}
        <ul style={{ listStyle: "none", margin: "6px 0 10px", padding: 0 }}>
          {p.weights.map((w) => (
            <li key={w.date} style={{ display: "flex", alignItems: "center", gap: 6, minHeight: 48 }}>
              <span style={{ flex: 1 }}>{w.date}: <strong>{fromKg(w.kg, p.units)} {unitW(p.units)}</strong></span>
              <Button as="a" href={`#/profile/weight/${w.date}`} size="large" style={{ minWidth: 48, minHeight: 48 }} aria-label={`Edit ${w.date}`}>Edit</Button>
              <Button size="large" style={{ minWidth: 48, minHeight: 48 }} aria-label={`Delete ${w.date}`} onClick={() => setConfirm(w.date)}>Delete</Button>
            </li>
          ))}
        </ul>
      </section>
      {confirm && <ConfirmDialog title={`Delete ${confirm}?`} text="This bodyweight entry is removed. You can undo this right after." confirm="Delete" danger onCancel={() => setConfirm(null)} onConfirm={() => { const x = confirm; setConfirm(null); void removeWeight(x); }} />}
    </>
  );
}

function EditForm({ d, store, onChanged }: { d: Loaded; store: WritableStore; onChanged: () => void }) {
  const p = d.profile;
  const [units, setUnits] = useState<Units>(p.units);
  const [age, setAge] = useState(p.age?.toString() ?? "");
  const [height, setHeight] = useState(p.heightCm ? String(fromCm(p.heightCm, p.units)) : "");
  const [goals, setGoals] = useState(p.goals.join("\n"));
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [failure, setFailure] = useState<string | null>(null);
  const switchUnits = (u: Units) => {
    if (u === units) return;
    const cm = Number(height) ? (units === "metric" ? Number(height) : Number(height) * 2.54) : null;
    setHeight(cm ? String(fromCm(cm, u)) : height);
    setUnits(u);
  };
  const save = async () => {
    const r = validateProfileFields({ age, height, goals }, units);
    setErrors(r.errors);
    if (!r.value) return;
    try {
      await store.updateProfile(d.athlete, (md) => setProfile(md, { ...parseProfile(md), ...r.value!, units }));
      onChanged();
      location.hash = "#/profile";
      showToast("Profile saved");
    } catch (x) { setFailure(x instanceof Error ? x.message : String(x)); }
  };
  return (
    <form onSubmit={(e) => (e.preventDefault(), void save())} noValidate>
      <div role="radiogroup" aria-label="Units" style={{ display: "flex", gap: 8, marginBottom: 14 }}>
        {(["metric", "imperial"] as const).map((u) => (
          <Button key={u} role="radio" aria-checked={units === u} appearance={units === u ? "primary" : "secondary"} size="large" style={{ flex: 1, minHeight: 48 }} onClick={() => switchUnits(u)}>{u === "metric" ? "Metric" : "Imperial"}</Button>
        ))}
      </div>
      <label style={field}>Age
        <Input aria-label="Age" inputMode="numeric" aria-invalid={!!errors.age} value={age} onChange={(_, v) => setAge(v.value)} size="large" style={{ width: "100%", minHeight: 48, marginTop: 4 }} />
        {errors.age && <p role="alert" style={err}>{errors.age}</p>}
      </label>
      <label style={field}>Height ({unitH(units)})
        <Input aria-label="Height" inputMode="decimal" aria-invalid={!!errors.height} value={height} onChange={(_, v) => setHeight(v.value)} size="large" style={{ width: "100%", minHeight: 48, marginTop: 4 }} />
        {errors.height && <p role="alert" style={err}>{errors.height}</p>}
      </label>
      <label style={field}>Goals (one per line)
        <Textarea aria-label="Goals" value={goals} onChange={(_, v) => setGoals(v.value)} resize="vertical" rows={4} style={{ width: "100%", marginTop: 4 }} />
        {errors.goals && <p role="alert" style={err}>{errors.goals}</p>}
      </label>
      {failure && <p role="alert" style={{ color: "crimson" }}>Not saved: {failure}</p>}
      <div style={{ display: "flex", gap: 14 }}>
        <Button as="a" href="#/profile" size="large" style={{ flex: 1, minHeight: 52 }}>Cancel</Button>
        <Button type="submit" appearance="primary" size="large" style={{ flex: 2, minHeight: 52 }}>Save changes</Button>
      </div>
    </form>
  );
}

function WeightForm({ d, store, date: editing, onChanged }: { d: Loaded; store: WritableStore; date: string | null; onChanged: () => void }) {
  const p = d.profile;
  const old = editing ? p.weights.find((w) => w.date === editing) : undefined;
  const [date, setDate] = useState(old?.date ?? today());
  const [value, setValue] = useState(old ? String(fromKg(old.kg, p.units)) : "");
  const [error, setError] = useState<string | null>(null);
  const save = async () => {
    const r = validateWeight(date, value, p.units, p.weights.map((w) => w.date).filter((x) => x !== old?.date));
    setError(r.error);
    if (r.error || r.kg === undefined) return;
    try {
      await store.updateProfile(d.athlete, (md) => { const cur = parseProfile(md); return setProfile(md, { ...cur, weights: [...cur.weights.filter((w) => w.date !== old?.date), { date, kg: toKg(Number(value), p.units) }] }); });
      onChanged();
      location.hash = "#/profile";
      showToast(old ? "Entry saved" : "Entry added");
    } catch (x) { setError(x instanceof Error ? x.message : String(x)); }
  };
  return (
    <form onSubmit={(e) => (e.preventDefault(), void save())} noValidate>
      <label style={field}>Date
        <Input aria-label="Date" type="date" value={date} onChange={(_, v) => setDate(v.value)} size="large" style={{ width: "100%", minHeight: 48, marginTop: 4 }} />
      </label>
      <label style={field}>Weight ({unitW(p.units)})
        <Input aria-label="Weight" inputMode="decimal" value={value} onChange={(_, v) => setValue(v.value)} size="large" style={{ width: "100%", minHeight: 48, marginTop: 4 }} />
      </label>
      {error && <p role="alert" style={err}>{error}</p>}
      <div style={{ display: "flex", gap: 14 }}>
        <Button as="a" href="#/profile" size="large" style={{ flex: 1, minHeight: 52 }}>Cancel</Button>
        <Button type="submit" appearance="primary" size="large" style={{ flex: 2, minHeight: 52 }}>{old ? "Save changes" : "Add entry"}</Button>
      </div>
    </form>
  );
}

export function ProfileEditPage({ store, revision, weight, onChanged }: { store: WritableStore; revision: number; weight: string | null | undefined; onChanged: () => void }) {
  const d = useProfile(store, revision);
  const title = weight === undefined ? "Edit profile" : weight === null ? "Add bodyweight" : "Edit bodyweight";
  return (
    <Page title={title} subtitle="Profile">
      {!d ? <p>Loading…</p> : "error" in d ? <p role="alert">Couldn't read your data: {d.error}</p>
        : weight === undefined ? <EditForm d={d} store={store} onChanged={onChanged} />
        : weight && !d.profile.weights.some((w) => w.date === weight) ? <p role="alert">No such entry.</p>
        : <WeightForm key={weight ?? "new"} d={d} store={store} date={weight} onChanged={onChanged} />}
    </Page>
  );
}
