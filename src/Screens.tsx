// Placeholder screens with the cheap read-only data: Splits, Exercises, History, Profile.
import { useEffect, useState, type ReactNode } from "react";
import { Button, Switch } from "@fluentui/react-components";
import { setSettings, useSettings, type ThemeSetting } from "./settings";
import exercises from "../exercises.json";
import type { WritableStore } from "../lib/store/fs-store";
import type { ExerciseNames, Logs } from "../lib/types";
import Page, { useCards } from "./Page";

function useLogs(store: WritableStore, revision: number) {
  const [state, setState] = useState<{ logs: Logs; names: ExerciseNames } | { error: string } | null>(null);
  useEffect(() => {
    let on = true;
    Promise.all([store.defaultAthlete().then((a) => store.readLogs(a)), store.readExerciseNames()]).then(
      ([logs, names]) => on && setState({ logs, names }),
      (e: unknown) => on && setState({ error: e instanceof Error ? e.message : String(e) }),
    );
    return () => {
      on = false;
    };
  }, [store, revision]);
  return state;
}

function Empty({ children }: { children: ReactNode }) {
  return <p style={{ margin: "18px 2px", opacity: 0.8 }}>{children}</p>;
}

function Loaded({ store, revision, children }: { store: WritableStore; revision: number; children: (d: { logs: Logs; names: ExerciseNames }) => ReactNode }) {
  const s = useLogs(store, revision);
  if (!s) return <Empty>Loading…</Empty>;
  if ("error" in s) return <p role="alert">Couldn't read your data: {s.error}</p>;
  return <>{children(s)}</>;
}

const shown = (names: ExerciseNames, id: string) => names[id]?.name ?? id;

export function Splits({ store, revision }: { store: WritableStore; revision: number }) {
  const c = useCards();
  return (
    <Page title="Splits" subtitle="Your training split" lead="The sessions that make up your week. Editing the split comes later.">
      <Loaded store={store} revision={revision}>
        {({ logs, names }) => {
          const by = new Map<string, { days: number; plan: string[] }>();
          for (const d of Object.keys(logs).sort()) {
            const l = logs[d];
            if (!l || !l.plan.length) continue;
            const cur = by.get(l.session);
            by.set(l.session, { days: (cur?.days ?? 0) + 1, plan: l.plan.map((p) => shown(names, p.exercise)) });
          }
          if (!by.size) return <Empty>No sessions yet. Add a log with a Plan to your data folder.</Empty>;
          return (
            <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
              {[...by].map(([name, v]) => (
                <section key={name} className={c.card} aria-label={name}>
                  <div className={c.name}>{name}</div>
                  <div style={{ fontSize: 13, opacity: 0.75, margin: "2px 0 6px" }}>{v.days} planned {v.days === 1 ? "day" : "days"} · {v.plan.length} exercises</div>
                  <ol style={{ margin: 0, paddingLeft: 20 }}>{v.plan.map((e, i) => <li key={i}>{e}</li>)}</ol>
                </section>
              ))}
            </div>
          );
        }}
      </Loaded>
    </Page>
  );
}

export function Exercises({ store, revision }: { store: WritableStore; revision: number }) {
  const c = useCards();
  return (
    <Page title="Exercises" subtitle="Your exercise list" lead="Every exercise the app knows. Adding your own comes later.">
      <Loaded store={store} revision={revision}>
        {({ logs, names }) => {
          const logged = (id: string) => Object.values(logs).filter((l) => l.actual.some((a) => a.exercise === id)).length;
          return (
            <ul style={{ display: "flex", flexDirection: "column", gap: 8, listStyle: "none", margin: 0, padding: 0 }}>
              {Object.keys(exercises).sort().map((id) => (
                <li key={id} className={c.card} style={{ minHeight: 48 }}>
                  <div className={c.name} style={{ fontSize: 19 }}>{names[id]?.name ?? id}</div>
                  <div style={{ fontSize: 13, opacity: 0.75 }}>{[names[id]?.kit, names[id]?.side, `logged on ${logged(id)} ${logged(id) === 1 ? "day" : "days"}`].filter(Boolean).join(" · ")}</div>
                </li>
              ))}
            </ul>
          );
        }}
      </Loaded>
    </Page>
  );
}

export function History({ store, revision }: { store: WritableStore; revision: number }) {
  const c = useCards();
  return (
    <Page title="History" subtitle="Past and planned days" lead="Every day in your log, newest first. A calendar view comes later.">
      <Loaded store={store} revision={revision}>
        {({ logs }) => {
          const days = Object.keys(logs).sort().reverse();
          if (!days.length) return <Empty>Nothing logged yet.</Empty>;
          return (
            <ul style={{ display: "flex", flexDirection: "column", gap: 8, listStyle: "none", margin: 0, padding: 0 }}>
              {days.map((d) => {
                const l = logs[d];
                if (!l) return null;
                const open = () => {
                  localStorage.setItem("tallylift.date", JSON.stringify(d));
                  location.hash = "#/today";
                };
                return (
                  <li key={d} className={c.card} style={{ padding: 0 }}>
                    <button type="button" onClick={open} style={{ all: "unset", boxSizing: "border-box", width: "100%", minHeight: 56, padding: "10px 14px", cursor: "pointer", display: "flex", justifyContent: "space-between", alignItems: "center" }} aria-label={`Open ${d}`}>
                      <span><strong>{d}</strong> · {l.session}</span>
                      <span style={{ fontSize: 13, opacity: 0.75 }}>{l.status ?? "done"} · {l.actual.length}/{l.plan.length || l.actual.length}</span>
                    </button>
                  </li>
                );
              })}
            </ul>
          );
        }}
      </Loaded>
    </Page>
  );
}

export function Profile({ dir, onChangeFolder }: { dir: string; onChangeFolder: () => void }) {
  const link = { display: "flex", alignItems: "center", minHeight: 52, padding: "0 14px", textDecoration: "none", color: "inherit" } as const;
  const c = useCards();
  return (
    <Page title="Profile" subtitle="You and your data" lead="Profile details and goals come later. For now, settings and tools.">
      <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
        <section className={c.card} aria-label="Data folder">
          <strong>Data folder</strong>
          <div style={{ wordBreak: "break-all", fontSize: 14, margin: "4px 0 10px" }}>{dir}</div>
          <Button size="large" style={{ minHeight: 48 }} onClick={onChangeFolder}>Change data folder</Button>
        </section>
        <section className={c.card} style={{ padding: 0 }} aria-label="Tools">
          <a href="#/profile/settings" style={link}>Settings: theme and left-handed mode</a>
          <a href="#/profile/quick-add" style={link}>Quick add: log a set on any day</a>
        </section>
      </div>
    </Page>
  );
}

const THEMES: [ThemeSetting, string][] = [["light", "Light"], ["dark", "Dark"], ["system", "System"]];

export function SettingsScreen() {
  const c = useCards();
  const { theme, leftHanded } = useSettings();
  return (
    <Page title="Settings" subtitle="Look and feel" lead="Saved on this device.">
      <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
        <section className={c.card} aria-label="Theme">
          <strong>Theme</strong>
          <div role="radiogroup" aria-label="Theme" style={{ display: "flex", gap: 8, marginTop: 10 }}>
            {THEMES.map(([value, label]) => (
              <Button key={value} role="radio" aria-checked={theme === value} appearance={theme === value ? "primary" : "secondary"} size="large" style={{ flex: 1, minHeight: 48, minWidth: 0, padding: "0 4px" }} onClick={() => setSettings({ theme: value })}>
                {label}
              </Button>
            ))}
          </div>
        </section>
        <section className={c.card} aria-label="Hand">
          <Switch checked={leftHanded} onChange={(_, d) => setSettings({ leftHanded: d.checked })} label="Left-handed mode" style={{ minHeight: 48 }} />
          <div style={{ fontSize: 14, opacity: 0.8 }}>Mirrors the bottom bar, the −/+ steppers and the action buttons for your left thumb.</div>
        </section>
      </div>
    </Page>
  );
}
