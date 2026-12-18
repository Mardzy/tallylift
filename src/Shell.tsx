// The app shell: pick a data folder, then show sessions or log a set.
import { useEffect, useMemo, useState } from "react";
import { isTauri } from "@tauri-apps/api/core";
import { appDataDir } from "@tauri-apps/api/path";
import { open } from "@tauri-apps/plugin-dialog";
import exercises from "../exercises.json";
import { createFsStore, type DataFs } from "../lib/store/fs-store";
import { memoryFs } from "../lib/store/memory-fs";
import type { ExerciseNames } from "../lib/types";
import FirstRun, { COACH } from "./FirstRun";
import { setFirstRun } from "./Onboarding";
import { ToastHost } from "./toast";
import { useSettings } from "./settings";
import useDarkMode from "./useDarkMode";
import { resolve, type Tab } from "./routes";
import { flagValue, useFlagsStore, type FlagName } from "./shared/flags";
import { DataProvider } from "./data/hooks";
import { sampleFiles, seed } from "./data/sample";
import { storeSource } from "./data/source";
import { tauriFs } from "./data/tauri-fs";
import { dirFor, disconnect, githubFs, isGitHubDir } from "./data/github-sync";
import SyncCard from "./SyncCard";

const KEY = "tallylift.dataDir";
const NAV: [tab: Tab, label: string][] = [["today", "Train"], ["history", "Results"]];
const MENU: [href: string, label: string, hint: string, flag?: FlagName][] = [
  ["#/profile", "Profile", "You, your bodyweight and data folder"],
  ["#/profile/quick-add", "Quick add", "Log a set on any day"],
  ["#/splits", "Splits", "Your sessions and their exercises"],
  ["#/exercises", "Exercises", "Search and edit the library"],
  ["#/more/about", "About and credits", "Data sources and thanks"],
  ["#/profile/settings", "Settings", "Theme, units and left-handed mode"],
  ["#/more/flag-example", "Flag example", "Shown only while its feature flag is on", "flagExample"],
];
const BAR = 56;
const DUMBBELL = "M20.57 14.86L22 13.43 20.57 12 17 15.57 8.43 7 12 3.43 10.57 2 9.14 3.43 7.71 2 5.57 4.14 4.14 2.71 2.71 4.14l1.43 1.43L2 7.71l1.43 1.43L2 10.57 3.43 12 7 8.43 15.57 17 12 20.57 13.43 22l1.43-1.43L16.29 22l2.14-2.14 1.43 1.43 1.43-1.43-1.43-1.43L22 16.29z";
const BARS = "M5 9.2h3V19H5zM10.6 5h2.8v14h-2.8zM16 13h3v6h-3z";

/** Hash routes (#/today, #/profile/quick-add): deep links and the back button work with no router library.
 *  The screens themselves are listed in routes.tsx; an old or unknown link is replaced in the address bar. */
function useRoute() {
  const get = () => {
    const r = resolve(location.hash.replace(/^#\/?/, ""));
    if (r.redirected) history.replaceState(null, "", `#/${r.route}`);
    return r;
  };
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
  const remove = fs.remove;
  fs.remove = async (p) => {
    await remove(p);
    localStorage.setItem(DEMO, JSON.stringify(fs.files));
  };
  return fs;
}

function fsFor(dir: string, onPulled: () => void): DataFs | null {
  if (isGitHubDir(dir)) return githubFs(onPulled); // null when the token was removed: back to the welcome screen
  return dir === BROWSER ? demoFs() : tauriFs(dir);
}

export default function Shell() {
  const [dir, setDir] = useState<string | null>(() => localStorage.getItem(KEY));
  const route = useRoute();
  const { leftHanded } = useSettings();
  const dark = useDarkMode();
  const [revision, setRevision] = useState(0);
  const [menu, setMenu] = useState(false);
  const overrides = useFlagsStore((s) => s.overrides);
  useEffect(() => setMenu(false), [route.route]);
  useEffect(() => {
    if (!menu) return;
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setMenu(false);
    addEventListener("keydown", esc);
    return () => removeEventListener("keydown", esc);
  }, [menu]);
  const fs = useMemo(() => (dir ? fsFor(dir, () => setRevision((r) => r + 1)) : null), [dir]);
  const store = useMemo(() => (fs ? createFsStore(fs, exercises as ExerciseNames) : null), [fs]);
  const source = useMemo(() => (store ? storeSource(store) : null), [store]);

  useEffect(() => {
    if (dir) localStorage.setItem(KEY, dir);
  }, [dir]);

  if (!dir || !store || !source) {
    return (
      <FirstRun
        canPickFolder={isTauri()}
        onStart={async (files, kind) => {
          setFirstRun(kind);
          if (!isTauri()) {
            localStorage.setItem(DEMO, JSON.stringify(files));
            setDir(BROWSER);
            if (kind === "wizard") location.hash = "#/build";
            return;
          }
          const target = await appDataDir();
          const out = tauriFs(target);
          for (const [path, text] of Object.entries(files)) {
            const d = path.split("/").slice(0, -1).join("/");
            if (d) await out.mkdirp(d);
            await out.writeText(path, text);
          }
          setDir(target);
          if (kind === "wizard") location.hash = "#/build";
        }}
        onSample={async () => {
          setFirstRun(null);
          if (!isTauri()) {
            localStorage.removeItem(DEMO);
            return setDir(BROWSER);
          }
          const target = await appDataDir();
          await seed(tauriFs(target));
          setDir(target);
        }}
        onGitHub={async (config) => {
          // First pull before showing anything, so the screens open on the repo's data.
          const synced = githubFs(() => setRevision((r) => r + 1));
          const r = synced ? await synced.sync() : { ok: false as const, error: "Not connected." };
          if (!r.ok) {
            disconnect();
            throw new Error(r.error);
          }
          if (synced && !(await synced.exists(".coach.json"))) await synced.writeText(".coach.json", COACH("me")); // an empty repo becomes a data folder
          setFirstRun("empty");
          setDir(dirFor(config));
        }}
        onFolder={async () => {
          const picked = (await open({ directory: true, title: "Choose data folder" })) as string | null;
          if (picked) setDir(picked);
        }}
      />
    );
  }

  const bump = () => setRevision((r) => r + 1);
  const tab = route.entry.tab;
  const changeFolder = () => (localStorage.removeItem(KEY), setDir(null));
  const sync = isGitHubDir(dir) ? <SyncCard onChanged={bump} onDisconnect={() => (disconnect(), changeFolder())} /> : undefined;
  const screen = route.entry.render({ store, dir, revision, onChanged: bump, changeFolder, sync, params: route.params });

  return (
    <DataProvider source={source} revision={revision}>
      <div style={{ paddingBottom: "calc(64px + env(safe-area-inset-bottom))" }}>{screen}</div>
      {menu && (
        <div style={{ position: "fixed", inset: 0, zIndex: 55, bottom: `calc(${BAR}px + env(safe-area-inset-bottom))` }}>
          <div onClick={() => setMenu(false)} style={{ position: "absolute", inset: 0, background: "rgba(0,0,0,.5)" }} />
          <div role="dialog" aria-label="More" aria-modal="false" style={{ position: "absolute", left: 0, right: 0, bottom: 0, background: dark ? "#292929" : "#fff", color: dark ? "#fff" : "#242424", borderRadius: "16px 16px 0 0", padding: "8px 8px 12px", font: "16px Barlow, system-ui, sans-serif" }}>
            {MENU.filter(([, , , flag]) => !flag || flagValue(flag, overrides)).map(([href, label, hint]) => (
              <a key={href} href={href} style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12, minHeight: 56, padding: "0 12px", color: "inherit", textDecoration: "none", fontWeight: 600, flexDirection: leftHanded ? "row-reverse" : "row" }}>
                <span>{label}</span>
                <span style={{ fontSize: 13, fontWeight: 400, opacity: 0.75, textAlign: leftHanded ? "left" : "right" }}>{hint}</span>
              </a>
            ))}
          </div>
        </div>
      )}
      <ToastHost dark={dark} bottom={`calc(${BAR + 12}px + env(safe-area-inset-bottom))`} />
      <nav aria-label="Main" style={{ position: "fixed", left: 0, right: 0, bottom: 0, zIndex: 60, display: "flex", flexDirection: leftHanded ? "row-reverse" : "row", background: "#222", paddingBottom: "env(safe-area-inset-bottom)", font: "600 12px Barlow, system-ui, sans-serif" }}>
        {NAV.map(([r, label]) => (
          <a key={r} href={`#/${r}`} onClick={() => r === "today" && dispatchEvent(new Event("tallylift-today"))} aria-current={tab === r ? "page" : undefined} style={{ flex: 1, minHeight: BAR, display: "flex", alignItems: "center", justifyContent: "center", textDecoration: "none", color: "#fff", background: tab === r ? "#555" : "transparent", borderTop: tab === r ? "3px solid #d7262d" : "3px solid transparent" }}>
            <span style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 3 }}><svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true" fill="currentColor"><path d={r === "today" ? DUMBBELL : BARS} /></svg>{label}</span>
          </a>
        ))}
        <button type="button" aria-haspopup="dialog" aria-expanded={menu} aria-label="More" aria-current={tab === "more" ? "page" : undefined} onClick={() => setMenu((m) => !m)} style={{ flex: 1, minHeight: BAR, display: "flex", flexDirection: "column", gap: 4, alignItems: "center", justifyContent: "center", border: "none", borderTop: tab === "more" || menu ? "3px solid #d7262d" : "3px solid transparent", color: "#fff", font: "inherit", background: tab === "more" || menu ? "#555" : "transparent", cursor: "pointer" }}>
          <svg width="22" height="16" viewBox="0 0 22 16" aria-hidden="true"><path d="M1 2h20M1 8h20M1 14h20" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" /></svg>
        </button>
      </nav>
    </DataProvider>
  );
}
