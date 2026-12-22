// First run: welcome and how to start. "Build my split" opens the wizard inside the app (Wizard.tsx).
import { useState } from "react";
import { Button } from "@fluentui/react-components";
import Page from "./Page";
import { GitHubSetup } from "./features/sync";
import type { GitHubConfig } from "./data/github-sync";
import { DisclaimerNotice, recordDisclaimerAck } from "./shared/disclaimer";

const isAndroid = /android/i.test(navigator.userAgent);
const btn = { width: "100%", minHeight: 56 } as const;

export type StartKind = "wizard" | "empty";
export interface FirstRunProps {
  canPickFolder: boolean;
  onSample: () => Promise<void>;
  onFolder: () => Promise<void>;
  onStart: (files: Record<string, string>, kind: StartKind) => Promise<void>;
  /** After a GitHub repo was connected (token checked and saved). */
  onGitHub: (config: GitHubConfig) => Promise<void>;
}

export const COACH = (athlete: string) => JSON.stringify({ schema: 1, units: "kg", language: "en", default_athlete: athlete, athletes: { [athlete]: { name: "Me" } } }, null, 2) + "\n";

export default function FirstRun({ canPickFolder, onSample, onFolder, onStart, onGitHub }: FirstRunProps) {
  const [screen, setScreen] = useState<"welcome" | "start" | "github">("welcome");
  const [error, setError] = useState<string | null>(null);
  const run = (f: () => Promise<void>) => f().catch((e: unknown) => setError(e instanceof Error ? e.message : String(e)));

  if (screen === "welcome")
    return (
      <Page title="TallyLift" subtitle="Welcome">
        <div style={{ display: "flex", flexDirection: "column", gap: 18, paddingTop: 24 }}>
          <p style={{ margin: 0, fontSize: 28, lineHeight: 1.2, fontWeight: 700 }}>Log sets fast. Your data stays yours.</p>
          <DisclaimerNotice />
          <Button appearance="primary" size="large" style={btn} onClick={() => { recordDisclaimerAck(); setScreen("start"); }}>Get started</Button>
        </div>
      </Page>
    );

  if (screen === "github") return <GitHubSetup onConnected={onGitHub} onBack={() => setScreen("start")} />;

  return (
    <Page title="TallyLift" subtitle="How do you want to start?" lead="Pick one. You can change everything later.">
      <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
        <Button appearance="primary" size="large" style={{ ...btn, minHeight: 64, fontSize: 19 }} onClick={() => void run(() => onStart({ ".coach.json": COACH("me") }, "wizard"))}>Build my split</Button>
        <p style={{ margin: "-6px 2px 0", fontSize: 14 }}>Set up your own, or start on full body if you're not sure. You can leave at any step and come back.</p>
        <Button size="large" style={btn} onClick={() => void run(() => onStart({ ".coach.json": COACH("me") }, "empty"))}>Start empty</Button>
        <Button size="large" style={btn} disabled aria-describedby="import-soon">Import a shared split</Button>
        <p id="import-soon" style={{ margin: "-6px 2px 0", fontSize: 14 }}>Coming soon.</p>
        <Button size="large" style={btn} onClick={() => setScreen("github")}>Sync with GitHub</Button>
        <p style={{ margin: "-6px 2px 0", fontSize: 14 }}>Use the repository your coach data already lives in. Works offline and syncs when you're back online.</p>
        <Button size="large" style={btn} onClick={() => void run(onSample)}>Try with sample data</Button>
        {canPickFolder && !isAndroid && <Button appearance="transparent" size="large" style={{ minHeight: 48 }} onClick={() => void run(onFolder)}>Use an existing data folder</Button>}
        <Button appearance="transparent" size="large" style={{ minHeight: 48 }} onClick={() => setScreen("welcome")}>Back</Button>
        {error && <p role="alert" style={{ color: "crimson" }}>{error}</p>}
      </div>
    </Page>
  );
}
