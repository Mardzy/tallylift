// The app shell: pick a data folder, then show sessions or log a set.
import { useEffect, useMemo, useState } from "react";
import { isTauri } from "@tauri-apps/api/core";
import { appDataDir } from "@tauri-apps/api/path";
import { open } from "@tauri-apps/plugin-dialog";
import exercises from "../exercises.json";
import { createFsStore, type DataFs } from "../lib/store/fs-store";
import { memoryFs } from "../lib/store/memory-fs";
import type { ExerciseNames } from "../lib/types";
import App from "./App";
import LogSet from "./LogSet";
import Workout from "./Workout";
import { DataProvider } from "./data/hooks";
import { sampleFiles, seed } from "./data/sample";
import { storeSource } from "./data/source";
import { tauriFs } from "./data/tauri-fs";

const KEY = "tallylift.dataDir";
type Tab = "workout" | "overview" | "quick";
const TABS: [Tab, string][] = [["workout", "Workout"], ["overview", "Overview"], ["quick", "Quick add"]];
const BROWSER = "(browser demo, in memory)";
const box = { padding: 16, font: "16px system-ui, sans-serif", maxWidth: 560, margin: "0 auto" } as const;
const btn = { padding: "12px 16px", fontSize: 16, margin: "6px 0", width: "100%" } as const;

const DEMO = "tallylift.demoFiles";

/** Browser demo: sample data kept in localStorage, so it survives a reload (clear site data to reset). */
function demoFs(): DataFs {
  const fs = memoryFs((JSON.parse(localStorage.getItem(DEMO) ?? "null") as Record<string, string> | null) ?? sampleFiles);
  const write = fs.writeText;
  fs.writeText = async (p, text) => {
    await write(p, text);
    localStorage.setItem(DEMO, JSON.stringify(fs.files));
  };
  return fs;
}

function fsFor(dir: string): DataFs {
  return dir === BROWSER ? demoFs() : tauriFs(dir);
}

export default function Shell() {
  const [dir, setDir] = useState<string | null>(() => (isTauri() ? localStorage.getItem(KEY) : BROWSER));
  const [error, setError] = useState<string | null>(null);
  const [tab, setTabState] = useState<Tab>(() => (localStorage.getItem("tallylift.tab") as Tab | null) ?? "workout");
  const setTab = (t: Tab) => (localStorage.setItem("tallylift.tab", t), setTabState(t));
  const [revision, setRevision] = useState(0);
  const fs = useMemo(() => (dir ? fsFor(dir) : null), [dir]);
  const store = useMemo(() => (fs ? createFsStore(fs, exercises as ExerciseNames) : null), [fs]);
  const source = useMemo(() => (store ? storeSource(store) : null), [store]);

  useEffect(() => {
    if (dir && dir !== BROWSER) localStorage.setItem(KEY, dir);
  }, [dir]);

  const choose = async (pick: () => Promise<string | null>, seedIt: boolean) => {
    setError(null);
    try {
      const picked = await pick();
      if (!picked) return;
      if (seedIt) await seed(tauriFs(picked));
      setDir(picked);
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    }
  };

  if (!dir || !store || !source) {
    return (
      <main style={box}>
        <h1>TallyLift</h1>
        <p>Choose where your training data lives (the coach data folder with <code>athletes/</code> in it).</p>
        <button style={btn} onClick={() => void choose(async () => (await open({ directory: true, title: "Choose data folder" })) as string | null, false)}>
          Choose data folder…
        </button>
        <button style={btn} onClick={() => void choose(() => appDataDir(), true)}>
          Use app storage with sample data
        </button>
        {error && <p style={{ color: "crimson" }}>{error}</p>}
      </main>
    );
  }

  return (
    <DataProvider source={source} revision={revision}>
      <nav style={{ display: "flex", position: "sticky", top: 0, zIndex: 10, background: "#222" }}>
        {TABS.map(([t, label]) => (
          <button key={t} onClick={() => setTab(t)} style={{ flex: 1, padding: 12, minHeight: 48, fontSize: 16, border: 0, color: "#fff", background: tab === t ? "#555" : "transparent" }}>
            {label}
          </button>
        ))}
        <button onClick={() => (isTauri() ? (localStorage.removeItem(KEY), setDir(null)) : setRevision((r) => r + 1))} style={{ padding: 12, minWidth: 48, border: 0, color: "#fff", background: "transparent" }} title={dir} aria-label="Change data folder">
          ⚙
        </button>
      </nav>
      {tab === "workout" ? <Workout store={store} onSaved={() => setRevision((r) => r + 1)} /> : tab === "overview" ? <App /> : <LogSet store={store} dir={dir} onSaved={() => setRevision((r) => r + 1)} />}
    </DataProvider>
  );
}
