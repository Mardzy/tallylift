// Placeholder screens with the cheap read-only data: Splits, Exercises, History, Profile.
import { formatDate } from "../lib/dates";
import { useEffect, useState, type ReactNode } from "react";
import { Button, Input, Switch } from "@fluentui/react-components";
import { maskKey, setApiKey, useApiKey } from "./apiKey";
import { setSettings, useSettings, type ThemeSetting } from "./settings";
import type { WritableStore } from "../lib/store/fs-store";
import type { ExerciseNames, Logs } from "../lib/types";
import Credit from "./components/Credit";
import { ProfileDetails } from "./ProfileScreen";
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

export function Loaded({ store, revision, children }: { store: WritableStore; revision: number; children: (d: { logs: Logs; names: ExerciseNames }) => ReactNode }) {
  const s = useLogs(store, revision);
  if (!s) return <Empty>Loading…</Empty>;
  if ("error" in s) return <p role="alert">Couldn't read your data: {s.error}</p>;
  return <>{children(s)}</>;
}

export function History({ store, revision }: { store: WritableStore; revision: number }) {
  const c = useCards();
  return (
    <Page title="Results" lead="Every day in your log, newest first.">
      <Loaded store={store} revision={revision}>
        {({ logs }) => {
          const days = Object.keys(logs).sort().reverse();
          if (!days.length) return <Empty>Nothing logged yet. <a href="#/profile/quick-add" style={{ color: "inherit", fontWeight: 600 }}>Log your first set</a>.</Empty>;
          return (
            <ul style={{ display: "flex", flexDirection: "column", gap: 8, listStyle: "none", margin: 0, padding: 0 }}>
              {days.map((d) => {
                const l = logs[d];
                if (!l) return null;
                const open = () => {
                  location.hash = `#/history/${d}`;
                };
                return (
                  <li key={d} className={c.card} style={{ padding: 0 }}>
                    <button type="button" onClick={open} style={{ all: "unset", boxSizing: "border-box", width: "100%", minHeight: 56, padding: "10px 14px", cursor: "pointer", display: "flex", justifyContent: "space-between", alignItems: "center" }} aria-label={`Open ${d}`}>
                      <span><strong>{formatDate(d)}</strong> · {l.session}</span>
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

const THEMES: [ThemeSetting, string][] = [["light", "Light"], ["dark", "Dark"], ["system", "System"]];

export function SettingsScreen({ dir, onChangeFolder }: { dir: string; onChangeFolder: () => void }) {
  const c = useCards();
  const { theme, leftHanded, units } = useSettings();
  return (
    <Page title="Settings">
      <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
        <section className={c.card} aria-label="Units">
          <strong>Units</strong>
          <div role="radiogroup" aria-label="Units" style={{ display: "flex", gap: 8, marginTop: 10 }}>
            {([["metric", "Metric (kg, cm)"], ["imperial", "Imperial (lb, in)"]] as const).map(([value, text]) => (
              <Button key={value} role="radio" aria-checked={units === value} appearance={units === value ? "primary" : "secondary"} size="large" style={{ flex: 1, minHeight: 48 }} onClick={() => setSettings({ units: value })}>{text}</Button>
            ))}
          </div>
          <small style={{ display: "block", marginTop: 8 }}>Applies to weights, bodyweight and height. Your files always hold kg and cm.</small>
        </section>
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
        <ApiKeySection />
        <section className={c.card} aria-label="Data folder">
          <strong>Data folder</strong>
          <div style={{ wordBreak: "break-all", fontSize: 14, margin: "4px 0 6px" }}>{dir}</div>
          <small style={{ display: "block", marginBottom: 10 }}>Opens the welcome screen again, to pick a folder, build a new split or try the sample data. Your current files are not deleted.</small>
          <Button size="large" style={{ minHeight: 48 }} onClick={onChangeFolder}>Change data folder</Button>
        </section>
      </div>
    </Page>
  );
}

function ApiKeySection() {
  const c = useCards();
  const key = useApiKey();
  const [draft, setDraft] = useState("");
  return (
    <section className={c.card} aria-label="Claude API key">
      <strong>Claude API key</strong>
      <div style={{ fontSize: 14, margin: "4px 0 6px" }}>{maskKey(key)}</div>
      <small style={{ display: "block", marginBottom: 10 }}>Used for logging food from text or a photo. Kept on this device only, never in your data folder. Photos are sent to Claude once and not saved.</small>
      <div style={{ display: "flex", gap: 8 }}>
        <Input type="password" aria-label="API key" placeholder="sk-ant-…" value={draft} onChange={(_, d) => setDraft(d.value)} style={{ flex: 1, minHeight: 48 }} />
        <Button size="large" appearance="primary" style={{ minHeight: 48 }} disabled={!draft.trim()} onClick={() => (setApiKey(draft), setDraft(""))}>Save</Button>
      </div>
      {key && <Button size="large" style={{ minHeight: 48, marginTop: 8 }} onClick={() => setApiKey("")}>Remove key</Button>}
    </section>
  );
}

export function About() {
  const c = useCards();
  return (
    <Page title="About">
      <a href="#/profile" style={{ display: "inline-flex", alignItems: "center", minHeight: 48, color: "inherit", fontWeight: 600 }}>Back to Profile</a>
      <section className={c.card} aria-label="Credits">
        <strong>TallyLift</strong>
        <p style={{ margin: "6px 0 0" }}>A training log that keeps your data in plain files. Credits for the exercise data sources will be listed here once the exercise library is imported.</p>
      </section>
      <Credit />
    </Page>
  );
}
