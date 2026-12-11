// Profile: date of birth, height, goals and dated bodyweight entries, written to profile.md (app block only).
import { useEffect, useRef, useState } from "react";
import { Button, Input, Textarea } from "@fluentui/react-components";
import { dmyToIso, isoToDmy, todayIso } from "../lib/dates";
import { ageOf, parseProfile, setProfile, validateDate, validateProfileFields, validateWeight, type Profile as ProfileData } from "../lib/profile";
import { fromCm, fromKg, heightUnit, toKg, weightUnit } from "../lib/units";
import type { WritableStore } from "../lib/store/fs-store";
import ConfirmDialog from "./ConfirmDialog";
import Page, { AddButton, useCards } from "./Page";
import { useSettings } from "./settings";
import { showToast } from "./toast";

const field = { display: "block", margin: "0 0 14px", fontSize: 13, fontWeight: 600, textTransform: "uppercase", letterSpacing: ".04em" } as const;
const err = { color: "crimson", fontSize: 14, margin: "4px 0 0", textTransform: "none", fontWeight: 400 } as const;

/** dd/mm/yyyy text entry plus the device's date picker. */
function DateField({ label, value, onChange, error }: { label: string; value: string; onChange: (v: string) => void; error?: string | undefined }) {
  const picker = useRef<HTMLInputElement>(null);
  return (
    <label style={field}>{label}
      <span style={{ display: "flex", gap: 8, marginTop: 4, position: "relative" }}>
        <Input aria-label={label} inputMode="numeric" placeholder="dd/mm/yyyy" aria-invalid={!!error} value={value} onChange={(_, v) => onChange(v.value)} size="large" style={{ flex: 1, minHeight: 48 }} />
        <Button type="button" size="large" style={{ minHeight: 48 }} aria-label={`Pick ${label.toLowerCase()}`} onClick={() => { try { picker.current?.showPicker(); } catch { picker.current?.focus(); } }}>Pick</Button>
        <input ref={picker} type="date" tabIndex={-1} aria-hidden="true" max={todayIso()} value={dmyToIso(value) ?? ""} onChange={(e) => e.target.value && onChange(isoToDmy(e.target.value))} style={{ position: "absolute", right: 0, bottom: 0, width: 1, height: 1, opacity: 0, pointerEvents: "none" }} />
      </span>
      {error && <p role="alert" style={err}>{error}</p>}
    </label>
  );
}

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
  const { leftHanded, units } = useSettings();
  const d = useProfile(store, revision);
  const [confirm, setConfirm] = useState<string | null>(null);
  if (!d) return <p style={{ margin: "18px 2px" }}>Loading…</p>;
  if ("error" in d) return <p role="alert">Couldn't read your data: {d.error}</p>;
  const { athlete, profile: p } = d;
  const save = (next: ProfileData) => store.updateProfile(athlete, (md) => setProfile(md, next)).then(onChanged);
  const removeWeight = async (date: string) => {
    const gone = p.weights.find((w) => w.date === date);
    await save({ ...p, weights: p.weights.filter((w) => w.date !== date) });
    if (gone) showToast(`Deleted ${isoToDmy(date)}`, { label: "Undo", run: async () => {
      await store.updateProfile(athlete, (md) => { const cur = parseProfile(md); return setProfile(md, { ...cur, weights: [...cur.weights.filter((w) => w.date !== date), gone] }); });
      onChanged();
    } });
  };
  return (
    <>
      <section className={c.card} aria-label="About you">
        <strong>About you</strong>
        <dl style={{ margin: "6px 0 10px" }}>
          <dt>Date of birth</dt><dd style={{ margin: "0 0 4px" }}>{p.birthDate ? isoToDmy(p.birthDate) : "Not set"}</dd>
          <dt>Age</dt><dd style={{ margin: "0 0 4px" }}>{ageOf(p) ?? "Not set"}</dd>
          <dt>Height</dt><dd style={{ margin: "0 0 4px" }}>{p.heightCm ? `${fromCm(p.heightCm, units)} ${heightUnit(units)}` : "Not set"}</dd>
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
              <span style={{ flex: 1 }}>{isoToDmy(w.date)}: <strong>{fromKg(w.kg, units)} {weightUnit(units)}</strong></span>
              <Button as="a" href={`#/profile/weight/${w.date}`} size="large" style={{ minWidth: 48, minHeight: 48 }} aria-label={`Edit ${isoToDmy(w.date)}`}>Edit</Button>
              <Button size="large" style={{ minWidth: 48, minHeight: 48 }} aria-label={`Delete ${isoToDmy(w.date)}`} onClick={() => setConfirm(w.date)}>Delete</Button>
            </li>
          ))}
        </ul>
      </section>
      {confirm && <ConfirmDialog title={`Delete ${isoToDmy(confirm)}?`} text="This bodyweight entry is removed. You can undo this right after." confirm="Delete" danger onCancel={() => setConfirm(null)} onConfirm={() => { const x = confirm; setConfirm(null); void removeWeight(x); }} />}
    </>
  );
}

function EditForm({ d, store, onChanged }: { d: Loaded; store: WritableStore; onChanged: () => void }) {
  const p = d.profile;
  const { units } = useSettings();
  const [birth, setBirth] = useState(p.birthDate ? isoToDmy(p.birthDate) : "");
  const [height, setHeight] = useState(p.heightCm ? String(fromCm(p.heightCm, units)) : "");
  const [goals, setGoals] = useState(p.goals.join("\n"));
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [failure, setFailure] = useState<string | null>(null);
  const save = async () => {
    const r = validateProfileFields({ birthDate: birth, height, goals }, units);
    setErrors(r.errors);
    if (!r.value) return;
    try {
      await store.updateProfile(d.athlete, (md) => setProfile(md, { ...parseProfile(md), ...r.value! }));
      onChanged();
      location.hash = "#/profile";
      showToast("Profile saved");
    } catch (x) { setFailure(x instanceof Error ? x.message : String(x)); }
  };
  return (
    <form onSubmit={(e) => (e.preventDefault(), void save())} noValidate>
      <DateField label="Date of birth" value={birth} onChange={setBirth} error={errors.birthDate} />
      {!birth && p.age !== null && <p style={{ margin: "-6px 0 14px" }}>Age on file: {p.age}. Enter a date of birth to replace it.</p>}
      {validateDate(birth, "x").iso && <p style={{ margin: "-6px 0 14px" }}>Age: {ageOf({ age: null, birthDate: validateDate(birth, "x").iso ?? null })}</p>}
      <label style={field}>Height ({heightUnit(units)})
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
  const { units } = useSettings();
  const old = editing ? p.weights.find((w) => w.date === editing) : undefined;
  const [date, setDate] = useState(isoToDmy(old?.date ?? todayIso()));
  const [value, setValue] = useState(old ? String(fromKg(old.kg, units)) : "");
  const [error, setError] = useState<string | null>(null);
  const save = async () => {
    const r = validateWeight(date, value, units, p.weights.map((w) => w.date).filter((x) => x !== old?.date));
    setError(r.error);
    if (r.error || r.kg === undefined || !r.iso) return;
    const iso = r.iso;
    try {
      await store.updateProfile(d.athlete, (md) => { const cur = parseProfile(md); return setProfile(md, { ...cur, weights: [...cur.weights.filter((w) => w.date !== old?.date), { date: iso, kg: toKg(Number(value), units) }] }); });
      onChanged();
      location.hash = "#/profile";
      showToast(old ? "Entry saved" : "Entry added");
    } catch (x) { setError(x instanceof Error ? x.message : String(x)); }
  };
  return (
    <form onSubmit={(e) => (e.preventDefault(), void save())} noValidate>
      <DateField label="Date" value={date} onChange={setDate} />
      <label style={field}>Weight ({weightUnit(units)})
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
