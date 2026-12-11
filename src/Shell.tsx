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
import Page from "./Page";
import Setup from "./Setup";
import Exercises, { ExerciseDetail } from "./ExercisesScreen";
import { History, Profile, SettingsScreen, Splits } from "./Screens";
import { useSettings } from "./settings";
import LogSet from "./LogSet";
import Workout from "./Workout";
import { DataProvider } from "./data/hooks";
import { sampleFiles, seed } from "./data/sample";
import { storeSource } from "./data/source";
import { tauriFs } from "./data/tauri-fs";

const KEY = "tallylift.dataDir";
const NAV: [route: string, label: string][] = [["today", "Today"], ["sessions", "Sessions"], ["splits", "Splits"], ["exercises", "Exercises"], ["history", "History"], ["profile", "Profile"]];

/** Hash routes (#/today, #/profile/quick-add): deep links and the back button work with no router library. */
function useRoute(): string {
  const get = () => location.hash.replace(/^#\/?/, "") || "today";
  const [route, setRoute] = useState(get);
  useEffect(() => {
    const on = () => setRoute(get());
    addEventListener("hashchange", on);
    return () => removeEventListener("hashchange", on);
  }, []);
  return route;
}
const BROWSER = "(browser demo, in memory)";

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
  const [dir, setDir] = useState<string | null>(() => localStorage.getItem(KEY));
  const route = useRoute();
  const { leftHanded } = useSettings();
  const [revision, setRevision] = useState(0);
  const fs = useMemo(() => (dir ? fsFor(dir) : null), [dir]);
  const store = useMemo(() => (fs ? createFsStore(fs, exercises as ExerciseNames) : null), [fs]);
  const source = useMemo(() => (store ? storeSource(store) : null), [store]);

  useEffect(() => {
    if (dir) localStorage.setItem(KEY, dir);
  }, [dir]);

  if (!dir || !store || !source) {
    return (
      <Setup
        canPickFolder={isTauri()}
        onSample={async () => {
          if (!isTauri()) return setDir(BROWSER);
          const target = await appDataDir();
          await seed(tauriFs(target));
          setDir(target);
        }}
        onFolder={async () => {
          const picked = (await open({ directory: true, title: "Choose data folder" })) as string | null;
          if (picked) setDir(picked);
        }}
      />
    );
  }

  const bump = () => setRevision((r) => r + 1);
  const [main = "today", sub] = route.split("/");
  const screen =
    main === "sessions" ? <App /> :
    main === "splits" ? <Splits store={store} revision={revision} /> :
    main === "exercises" && sub ? <ExerciseDetail store={store} revision={revision} id={decodeURIComponent(sub)} /> :
    main === "exercises" ? <Exercises store={store} revision={revision} /> :
    main === "history" ? <History store={store} revision={revision} /> :
    main === "profile" && sub === "settings" ? <SettingsScreen /> :
    main === "profile" && sub === "quick-add" ? (
      <Page title="Quick add" subtitle="Log a set on any day"><LogSet store={store} dir={dir} onSaved={bump} /></Page>
    ) :
    main === "profile" ? <Profile dir={dir} onChangeFolder={() => (localStorage.removeItem(KEY), setDir(null))} /> :
    <Workout store={store} onSaved={bump} />;

  return (
    <DataProvider source={source} revision={revision}>
      <div style={{ paddingBottom: "calc(64px + env(safe-area-inset-bottom))" }}>{screen}</div>
      <nav aria-label="Main" style={{ position: "fixed", left: 0, right: 0, bottom: 0, zIndex: 30, display: "flex", flexDirection: leftHanded ? "row-reverse" : "row", background: "#222", paddingBottom: "env(safe-area-inset-bottom)", font: "600 12px Barlow, system-ui, sans-serif" }}>
        {NAV.map(([r, label]) => (
          <a key={r} href={`#/${r}`} aria-current={main === r ? "page" : undefined} style={{ flex: 1, minHeight: 56, display: "flex", alignItems: "center", justifyContent: "center", textDecoration: "none", color: "#fff", background: main === r ? "#555" : "transparent", borderTop: main === r ? "3px solid #d7262d" : "3px solid transparent" }}>
            {label}
          </a>
        ))}
      </nav>
    </DataProvider>
  );
}
