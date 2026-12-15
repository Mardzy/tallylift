// Profile: date of birth, height, goals and dated bodyweight entries, written to profile.md (app block only).
import IconButton from "./components/IconButton";
import { useEffect, useRef, useState } from "react";
import { Button, Input, Textarea } from "@fluentui/react-components";
import { dmyToIso, isoToDmy, todayIso, formatDate } from "../lib/dates";
import { MEASURES, ageOf, parseProfile, setProfile, validateDate, validateMeasurement, type MeasureKey, type Measurement, validateProfileFields, validateWeight, type Profile as ProfileData } from "../lib/profile";
import { formatHeight, fromCm, fromKg, heightUnit, parseImperialHeight, precisionError, toKg, weightUnit } from "../lib/units";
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
  const [confirmM, setConfirmM] = useState<string | null>(null);
  if (!d) return <p style={{ margin: "18px 2px" }}>Loading…</p>;
  if ("error" in d) return <p role="alert">Couldn't read your data: {d.error}</p>;
  const { athlete, profile: p } = d;
  const save = (next: ProfileData) => store.updateProfile(athlete, (md) => setProfile(md, next)).then(onChanged);
  const removeWeight = async (date: string) => {
    const gone = p.weights.find((w) => w.date === date);
    await save({ ...p, weights: p.weights.filter((w) => w.date !== date) });
    if (gone) showToast(`Deleted ${formatDate(date)}`, { label: "Undo", run: async () => {
      await store.updateProfile(athlete, (md) => { const cur = parseProfile(md); return setProfile(md, { ...cur, weights: [...cur.weights.filter((w) => w.date !== date), gone] }); });
      onChanged();
    } });
  };
  const removeMeasurement = async (date: string) => {
    const gone = p.measurements.find((m) => m.date === date);
    await save({ ...p, measurements: p.measurements.filter((m) => m.date !== date) });
    if (gone) showToast(`Deleted measurements ${formatDate(date)}`, { label: "Undo", run: async () => {
      await store.updateProfile(athlete, (md) => { const cur = parseProfile(md); return setProfile(md, { ...cur, measurements: [...cur.measurements.filter((m) => m.date !== date), gone] }); });
      onChanged();
    } });
  };
  return (
    <>
      <section className={c.card} aria-label="About you">
        <div style={{ display: "flex", alignItems: "center", gap: 2 }}><strong>About you</strong><IconButton kind="pencil" label="Edit profile" href="#/profile/edit" /></div>
        <dl style={{ margin: "6px 0 10px" }}>
          <dt>Date of birth</dt><dd style={{ margin: "0 0 4px" }}>{p.birthDate ? <a href="#/profile/edit" style={{ color: "inherit" }}>{isoToDmy(p.birthDate)}</a> : "Not set"}</dd>
          <dt>Age</dt><dd style={{ margin: "0 0 4px" }}>{ageOf(p) ?? "Not set"}</dd>
          <dt>Height</dt><dd style={{ margin: "0 0 4px" }}>{p.heightCm ? formatHeight(p.heightCm, units) : "Not set"}</dd>
          <dt>Goals</dt>
          <dd style={{ margin: 0 }}>{p.goals.length ? <ul style={{ margin: 0, paddingLeft: 18 }}>{p.goals.map((g) => <li key={g}>{g}</li>)}</ul> : "None yet"}</dd>
        </dl>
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
              <a href={`#/profile/weight/${w.date}`} style={{ color: "inherit", textDecoration: "none", minHeight: 48, display: "inline-flex", alignItems: "center" }}>{formatDate(w.date)}: <strong style={{ marginLeft: 4 }}>{fromKg(w.kg, units)} {weightUnit(units)}</strong></a>
              <IconButton kind="pencil" label={`Edit ${formatDate(w.date)}`} href={`#/profile/weight/${w.date}`} />
              <span style={{ flex: 1 }} />
              <IconButton kind="trash" label={`Delete ${formatDate(w.date)}`} onClick={() => setConfirm(w.date)} />
            </li>
          ))}
        </ul>
      </section>
      <section className={c.card} aria-label="Measurements">
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12, flexDirection: leftHanded ? "row-reverse" : "row" }}>
          <strong>Measurements</strong>
          <AddButton href="#/profile/measurements/new" label="Add measurements" />
        </div>
        {!p.measurements.length && <p style={{ margin: "6px 0" }}>No entries yet. Log any of neck, chest, waist and more.</p>}
        <ul style={{ listStyle: "none", margin: "6px 0 0", padding: 0 }}>
          {p.measurements.map((m) => (
            <li key={m.date} style={{ display: "flex", alignItems: "center", gap: 6, minHeight: 48, padding: "4px 0" }}>
              <a href={`#/profile/measurements/${m.date}`} style={{ color: "inherit", textDecoration: "none", flex: 1, minWidth: 0 }}>
                <strong>{formatDate(m.date)}</strong>
                <span style={{ display: "block", fontSize: 14 }}>{MEASURES.filter(({ key }) => m[key] !== undefined).map(({ key, label }) => `${label} ${fromCm(m[key]!, units)} ${heightUnit(units)}`).join(" · ")}</span>
              </a>
              <IconButton kind="pencil" label={`Edit measurements ${formatDate(m.date)}`} href={`#/profile/measurements/${m.date}`} />
              <IconButton kind="trash" label={`Delete measurements ${formatDate(m.date)}`} onClick={() => setConfirmM(m.date)} />
            </li>
          ))}
        </ul>
      </section>
      {confirmM && <ConfirmDialog title={`Delete measurements ${formatDate(confirmM)}?`} text="This entry is removed. You can undo this right after." confirm="Delete" danger onCancel={() => setConfirmM(null)} onConfirm={() => { const x = confirmM; setConfirmM(null); void removeMeasurement(x); }} />}
      {confirm && <ConfirmDialog title={`Delete ${formatDate(confirm)}?`} text="This bodyweight entry is removed. You can undo this right after." confirm="Delete" danger onCancel={() => setConfirm(null)} onConfirm={() => { const x = confirm; setConfirm(null); void removeWeight(x); }} />}
    </>
  );
}

function EditForm({ d, store, onChanged }: { d: Loaded; store: WritableStore; onChanged: () => void }) {
  const p = d.profile;
  const { units } = useSettings();
  const [birth, setBirth] = useState(p.birthDate ? isoToDmy(p.birthDate) : "");
  const [height, setHeight] = useState(p.heightCm ? (units === "metric" ? String(fromCm(p.heightCm, units)) : formatHeight(p.heightCm, units)) : "");
  const [goals, setGoals] = useState(p.goals.join("\n"));
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [failure, setFailure] = useState<string | null>(null);
  const save = async () => {
    const typed = units === "metric" ? height : parseImperialHeight(height);
    const r = validateProfileFields({ birthDate: birth, height: typed, goals }, units);
    const precise = r.errors.height ? null : precisionError(typed, units === "metric" ? "Height" : "Height in inches");
    setErrors(precise ? { ...r.errors, height: precise } : r.errors);
    if (!r.value || precise) return;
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
      {units === "metric" ? (
        <label style={field}>Height (cm)
          <Input aria-label="Height (cm)" inputMode="decimal" aria-invalid={!!errors.height} value={height} onChange={(_, v) => setHeight(v.value)} size="large" style={{ width: "100%", minHeight: 48, marginTop: 4 }} />
          {errors.height && <p role="alert" style={err}>{errors.height}</p>}
        </label>
      ) : (
        <label style={field}>Height (ft and in)
          <Input aria-label="Height (ft and in)" inputMode="text" placeholder={`5'8"`} aria-invalid={!!errors.height} value={height} onChange={(_, v) => setHeight(v.value)} size="large" style={{ width: "100%", minHeight: 48, marginTop: 4 }} />
          {errors.height && <p role="alert" style={err}>{errors.height}</p>}
        </label>
      )}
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
    const v = validateWeight(date, value, units, p.weights.map((w) => w.date).filter((x) => x !== old?.date));
    const r = v.error ? v : { ...v, error: precisionError(value, "Weight") };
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
        <Input aria-label={`Weight (${weightUnit(units)})`} inputMode="decimal" value={value} onChange={(_, v) => setValue(v.value)} size="large" style={{ width: "100%", minHeight: 48, marginTop: 4 }} />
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
    <Page title={title}>
      {!d ? <p>Loading…</p> : "error" in d ? <p role="alert">Couldn't read your data: {d.error}</p>
        : weight === undefined ? <EditForm d={d} store={store} onChanged={onChanged} />
        : weight && !d.profile.weights.some((w) => w.date === weight) ? <p role="alert">No such entry.</p>
        : <WeightForm key={weight ?? "new"} d={d} store={store} date={weight} onChanged={onChanged} />}
    </Page>
  );
}

function MeasurementForm({ d, store, date: editing, onChanged }: { d: Loaded; store: WritableStore; date: string | null; onChanged: () => void }) {
  const p = d.profile;
  const { units } = useSettings();
  const old = editing ? p.measurements.find((m) => m.date === editing) : undefined;
  const [date, setDate] = useState(isoToDmy(old?.date ?? todayIso()));
  const [vals, setVals] = useState<Partial<Record<MeasureKey, string>>>(() => Object.fromEntries(MEASURES.filter(({ key }) => old?.[key] !== undefined).map(({ key }) => [key, String(fromCm(old![key]!, units))])));
  const [errors, setErrors] = useState<Record<string, string>>({});
  const save = async () => {
    const r = validateMeasurement(date, vals, units, p.measurements.map((m) => m.date).filter((x) => x !== old?.date));
    const precise = Object.fromEntries(MEASURES.filter(({ key }) => !r.errors[key]).flatMap(({ key, label }) => { const e = precisionError(vals[key] ?? "", label); return e ? [[key, e]] : []; }));
    setErrors({ ...r.errors, ...precise });
    if (!r.value || Object.keys(precise).length) return;
    const value: Measurement = r.value;
    try {
      await store.updateProfile(d.athlete, (md) => { const cur = parseProfile(md); return setProfile(md, { ...cur, measurements: [...cur.measurements.filter((m) => m.date !== old?.date), value] }); });
      onChanged();
      location.hash = "#/profile";
      showToast(old ? "Measurements saved" : "Measurements added");
    } catch (x) { setErrors({ form: x instanceof Error ? x.message : String(x) }); }
  };
  return (
    <form onSubmit={(e) => (e.preventDefault(), void save())} noValidate>
      <DateField label="Date" value={date} onChange={setDate} error={errors["date"]} />
      <p style={{ margin: "0 0 10px", fontSize: 14 }}>All fields are optional. Enter only what you measured.</p>
      {MEASURES.map(({ key, label }) => (
        <label key={key} style={field}>{label} ({heightUnit(units)})
          <Input aria-label={`${label} (${heightUnit(units)})`} inputMode="decimal" aria-invalid={!!errors[key]} value={vals[key] ?? ""} onChange={(_, v) => setVals((x) => ({ ...x, [key]: v.value }))} size="large" style={{ width: "100%", minHeight: 48, marginTop: 4 }} />
          {errors[key] && <p role="alert" style={err}>{errors[key]}</p>}
        </label>
      ))}
      {errors["form"] && <p role="alert" style={err}>{errors["form"]}</p>}
      <div style={{ display: "flex", gap: 14 }}>
        <Button as="a" href="#/profile" size="large" style={{ flex: 1, minHeight: 52 }}>Cancel</Button>
        <Button type="submit" appearance="primary" size="large" style={{ flex: 2, minHeight: 52 }}>{old ? "Save changes" : "Add entry"}</Button>
      </div>
    </form>
  );
}

export function MeasurementsEditPage({ store, revision, date, onChanged }: { store: WritableStore; revision: number; date: string | null; onChanged: () => void }) {
  const d = useProfile(store, revision);
  return (
    <Page title={date ? "Edit measurements" : "Add measurements"}>
      {!d ? <p>Loading…</p> : "error" in d ? <p role="alert">Couldn't read your data: {d.error}</p>
        : date && !d.profile.measurements.some((m) => m.date === date) ? <p role="alert">No such entry.</p>
        : <MeasurementForm key={date ?? "new"} d={d} store={store} date={date} onChanged={onChanged} />}
    </Page>
  );
}

/** The Profile tab: details plus links to Settings and Quick add. */
export function Profile({ store, revision, onChanged }: { store: WritableStore; revision: number; onChanged: () => void }) {
  const link = { display: "flex", alignItems: "center", minHeight: 52, padding: "0 14px", textDecoration: "none", color: "inherit" } as const;
  const c = useCards();
  return (
    <Page title="Profile">
      <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
        <ProfileDetails store={store} revision={revision} onChanged={onChanged} />
        <section className={c.card} style={{ padding: 0 }} aria-label="Tools">
          <a href="#/profile/settings" style={link}>Settings: theme and left-handed mode</a>
          <a href="#/profile/quick-add" style={link}>Quick add: log a set on any day</a>
        </section>
      </div>
    </Page>
  );
}
