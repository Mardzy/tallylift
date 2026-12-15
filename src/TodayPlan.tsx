// Today's split controls: what is next up, doing a different session, a one-off workout, and the
// "no active split" state. Today follows the active split only.
import { useEffect, useState } from "react";
import { Button, Input } from "@fluentui/react-components";
import { nextUp, planText, rotationList } from "../lib/active";
import { parseLog } from "../lib/parse-log";
import { todayIso } from "../lib/dates";
import { parseProgram, setRotation, setSession, validateSession, type Program } from "../lib/program";
import type { WritableStore } from "../lib/store/fs-store";
import type { Logs } from "../lib/types";
import { DraftCard } from "./Onboarding";
import { useCards } from "./Page";
import { showToast } from "./toast";

export interface SplitInfo { athlete: string; program: Program | null; logs: Logs }

/** The active split's program and the logs, re-read whenever data changes. */
export function useSplitInfo(store: WritableStore, revision: number): SplitInfo | null {
  const [info, setInfo] = useState<SplitInfo | null>(null);
  useEffect(() => {
    let on = true;
    void (async () => {
      const athlete = await store.defaultAthlete();
      const md = await store.readProgramMd(athlete);
      return { athlete, program: md ? parseProgram(md) : null, logs: await store.readLogs(athlete) };
    })().then((i) => on && setInfo(i), () => undefined);
    return () => { on = false; };
  }, [store, revision]);
  return info;
}

const sheet = { position: "fixed", inset: 0, zIndex: 90 } as const;
const panel = { position: "absolute", left: 12, right: 12, bottom: "calc(16px + env(safe-area-inset-bottom))", maxHeight: "80vh", overflowY: "auto", background: "var(--colorNeutralBackground1, #fff)", color: "var(--colorNeutralForeground1, #111)", borderRadius: 16, padding: 16 } as const;

/** Pick any session of the split for today. */
function SessionPicker({ store, info, date, started, onClose, onDone }: { store: WritableStore; info: SplitInfo; date: string; started: boolean; onClose: () => void; onDone: () => void }) {
  const program = info.program!;
  const next = nextUp(program, info.logs);
  const choose = async (name: string) => {
    const session = program.sessions.find((s) => s.name === name)!;
    const ok = await store.replaceDay(info.athlete, date, planText(session, info.logs, date));
    if (!ok) return showToast("Today already has logged sets, so it can't be swapped.");
    onClose();
    onDone();
    showToast(`Today is now ${name}`);
  };
  return (
    <div style={sheet}>
      <div onClick={onClose} style={{ position: "absolute", inset: 0, background: "rgba(0,0,0,.55)" }} />
      <div role="dialog" aria-label="Do a different session" aria-modal="true" style={panel}>
        <strong style={{ fontSize: 20 }}>Do a different session</strong>
        {started ? (
          <p style={{ margin: "8px 0 14px" }}>You have already logged sets today, so today's session can't be swapped. You can do another one tomorrow.</p>
        ) : (
          <>
            <p style={{ margin: "8px 0 12px" }}>Pick any session from your split for today. The rotation carries on from the session you choose.</p>
            <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
              {program.sessions.map((s) => (
                <Button key={s.name} size="large" appearance={s.name === next?.name ? "primary" : "secondary"} style={{ width: "100%", minHeight: 52, justifyContent: "space-between" }} onClick={() => void choose(s.name)}>
                  <span>{s.name}</span>
                  {s.name === next?.name && <span style={{ fontSize: 13 }}>Next up</span>}
                </Button>
              ))}
            </div>
          </>
        )}
        <Button size="large" style={{ width: "100%", minHeight: 52, marginTop: 12 }} onClick={onClose}>Close</Button>
      </div>
    </div>
  );
}

/** Keep today's one-off workout as a session of the split. */
function SaveAsSession({ store, info, date, name: initial, onClose, onDone }: { store: WritableStore; info: SplitInfo; date: string; name: string; onClose: () => void; onDone: () => void }) {
  const program = info.program!;
  const [name, setName] = useState(initial);
  const [inRotation, setInRotation] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const save = async () => {
    const e = validateSession(name, program.sessions.map((s) => s.name));
    setError(e);
    if (e) return;
    const plan = info.logs[date]?.plan ?? [];
    const slots = plan.map((p) => ({ exercise: p.exercise, sets: `${p.sets.length} x ${p.sets[0]?.reps.replace(/\+$/, "") ?? "8"}`, rpe: "", notes: "" }));
    await store.updateProgram(info.athlete, (md) => {
      const withSession = setSession(md, null, { name: name.trim(), description: "", extra: "", sections: [{ name: "", slots }] });
      return inRotation ? setRotation(withSession, [...parseProgram(md).rotation, name.trim()]) : withSession;
    });
    onClose();
    onDone();
    showToast(inRotation ? `Saved ${name.trim()} in the rotation` : `Saved ${name.trim()} as a spare session`);
  };
  return (
    <div style={sheet}>
      <div onClick={onClose} style={{ position: "absolute", inset: 0, background: "rgba(0,0,0,.55)" }} />
      <div role="dialog" aria-label="Save as a session" aria-modal="true" style={panel}>
        <strong style={{ fontSize: 20 }}>Save as a session</strong>
        <label style={{ display: "block", margin: "10px 0", fontSize: 13, fontWeight: 600 }}>Name
          <Input aria-label="Session name" value={name} onChange={(_, v) => setName(v.value)} size="large" style={{ width: "100%", minHeight: 48, marginTop: 4 }} />
        </label>
        {error && <p role="alert" style={{ color: "crimson", margin: "0 0 8px" }}>{error}</p>}
        <div role="radiogroup" aria-label="Where to keep it" style={{ display: "flex", flexDirection: "column", gap: 8 }}>
          <Button role="radio" aria-checked={!inRotation} appearance={!inRotation ? "primary" : "secondary"} size="large" style={{ minHeight: 52 }} onClick={() => setInRotation(false)}>Spare session, outside the rotation</Button>
          <Button role="radio" aria-checked={inRotation} appearance={inRotation ? "primary" : "secondary"} size="large" style={{ minHeight: 52 }} onClick={() => setInRotation(true)}>Add to the end of the rotation</Button>
        </div>
        <div style={{ display: "flex", gap: 12, marginTop: 12 }}>
          <Button size="large" style={{ flex: 1, minHeight: 52 }} onClick={onClose}>Cancel</Button>
          <Button appearance="primary" size="large" style={{ flex: 1, minHeight: 52 }} onClick={() => void save()}>Save</Button>
        </div>
      </div>
    </div>
  );
}

/** Next up, plus the two ways off the rotation. Shown above today's session. */
export function RotationCard({ store, info, date, sessionName, onChanged }: { store: WritableStore; info: SplitInfo; date: string; sessionName: string; onChanged: () => void }) {
  const c = useCards();
  const [picker, setPicker] = useState(false);
  const [save, setSave] = useState(false);
  const program = info.program;
  if (!program || program.status !== "active" || !program.sessions.length) return null;
  const started = info.logs[date]?.actual.some((a) => a.sets.length) ?? false;
  const list = rotationList(program);
  // Today's session counts as done for the rotation once it is started, or once it is planned.
  const after = nextUp(program, info.logs, started ? [] : [sessionName]);
  const inSplit = program.sessions.some((s) => s.name.toLowerCase() === sessionName.toLowerCase());
  return (
    <section className={c.card} aria-label="Rotation" style={{ margin: "0 0 12px" }}>
      <div style={{ fontWeight: 700 }}>Next up: {after?.name ?? "none"}</div>
      <div style={{ fontSize: 13, opacity: 0.8 }}>
        {inSplit ? `After ${sessionName}, in your ${list.length}-session rotation.` : `${sessionName} is a one-off. The rotation is unchanged.`}
      </div>
      <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginTop: 10 }}>
        <Button size="large" style={{ minHeight: 48 }} onClick={() => setPicker(true)}>Do a different session</Button>
        <Button as="a" href="#/oneoff" size="large" style={{ minHeight: 48 }}>Start a one-off workout</Button>
        {!inSplit && <Button size="large" style={{ minHeight: 48 }} onClick={() => setSave(true)}>Save as a session</Button>}
      </div>
      {picker && <SessionPicker store={store} info={info} date={todayIso()} started={info.logs[todayIso()]?.actual.some((a) => a.sets.length) ?? false} onClose={() => setPicker(false)} onDone={onChanged} />}
      {save && <SaveAsSession store={store} info={info} date={date} name={sessionName} onClose={() => setSave(false)} onDone={onChanged} />}
    </section>
  );
}

/** Today when there is nothing to follow: no split yet, or the split is paused or ended. */
export function NoSplit({ store, info, onChanged }: { store: WritableStore; info: SplitInfo | null; onChanged: () => void }) {
  const program = info?.program ?? null;
  const inactive = !!program && program.status !== "active" && program.sessions.length > 0;
  const [busy, setBusy] = useState(false);
  return (
    <main style={{ padding: 16, display: "flex", flexDirection: "column", gap: 10 }}>
      <DraftCard />
      {inactive ? (
        <>
          <h2 style={{ margin: 0 }}>No active split</h2>
          <p style={{ margin: 0 }}>{program!.title || "Your split"} is {program!.status}. Your history is kept.</p>
          <Button appearance="primary" size="large" style={{ minHeight: 52 }} disabled={busy} onClick={() => { setBusy(true); void store.setSplitStatus(info!.athlete, "active").then(() => { localStorage.removeItem("tallylift.date"); onChanged(); }); }}>Resume {program!.title || "your split"}</Button>
          <Button as="a" href="#/splits" size="large" style={{ minHeight: 52 }}>Start a new split</Button>
        </>
      ) : (
        <>
          <h2 style={{ margin: 0 }}>Nothing planned yet</h2>
          <p style={{ margin: 0 }}>Build a split with your sessions and exercises, or log a set on the spot.</p>
          <Button as="a" href="#/build" appearance="primary" size="large" style={{ minHeight: 52 }}>Build my split</Button>
          <Button as="a" href="#/splits/new" size="large" style={{ minHeight: 52 }}>Add your first session</Button>
        </>
      )}
      <Button as="a" href="#/oneoff" size="large" style={{ minHeight: 52 }}>Start a one-off workout</Button>
      <Button as="a" href="#/profile/quick-add" size="large" style={{ minHeight: 52 }}>Log your first set</Button>
    </main>
  );
}


/**
 * Today when the split has a session due but nothing is on today yet. Nothing is written until a tap: opening
 * the app on a rest day leaves no planned day behind, and a plan the coach wrote for today (once synced) is used
 * instead of one made here.
 */
export function UpNext({ store, info, plan, onChanged }: { store: WritableStore; info: SplitInfo; plan: { date: string; text: string }; onChanged: () => void }) {
  const c = useCards();
  const [busy, setBusy] = useState(false);
  const [picker, setPicker] = useState(false);
  const day = parseLog(plan.text);
  const start = async () => {
    setBusy(true);
    try {
      // false: the day already has a file (from the coach or another device); just show it.
      await store.createDay(info.athlete, plan.date, plan.text);
      onChanged();
    } finally {
      setBusy(false);
    }
  };
  return (
    <main style={{ padding: 16, display: "flex", flexDirection: "column", gap: 10 }}>
      <DraftCard />
      <h2 style={{ margin: 0 }}>Up next: {day.session}</h2>
      <section className={c.card} aria-label="Up next">
        <ul style={{ margin: 0, paddingLeft: 18 }}>
          {day.plan.map((p) => <li key={p.exercise}>{p.exercise} · {p.sets.length} sets</li>)}
        </ul>
      </section>
      <Button appearance="primary" size="large" style={{ minHeight: 52 }} disabled={busy} onClick={() => void start()}>Start {day.session}</Button>
      <Button size="large" style={{ minHeight: 52 }} onClick={() => setPicker(true)}>Do a different session</Button>
      <Button as="a" href="#/oneoff" size="large" style={{ minHeight: 52 }}>Start a one-off workout</Button>
      {picker && <SessionPicker store={store} info={info} date={plan.date} started={false} onClose={() => setPicker(false)} onDone={onChanged} />}
    </main>
  );
}
