// Settings: units, theme, left-handed mode and data folder. Silo 6.
import type { ReactNode } from "react";
import { Button, Switch } from "@fluentui/react-components";
import { setSettings, useSettings, type ThemeSetting } from "./settings";
import Page, { useCards } from "./Page";

const THEMES: [ThemeSetting, string][] = [["light", "Light"], ["dark", "Dark"], ["system", "System"]];

export default function SettingsScreen({ dir, onChangeFolder, sync }: { dir: string; onChangeFolder: () => void; /** The GitHub sync card, when sync is set up. */ sync?: ReactNode }) {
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
        {sync}
        {!sync && <section className={c.card} aria-label="Data folder">
          <strong>Data folder</strong>
          <div style={{ wordBreak: "break-all", fontSize: 14, margin: "4px 0 6px" }}>{dir}</div>
          <small style={{ display: "block", marginBottom: 10 }}>Opens the welcome screen again, to pick a folder, build a new split or try the sample data. Your current files are not deleted.</small>
          <Button size="large" style={{ minHeight: 48 }} onClick={onChangeFolder}>Change data folder</Button>
        </section>}
      </div>
    </Page>
  );
}

