// First run: choose where the training data lives.
import { useState } from "react";
import { Button } from "@fluentui/react-components";
import Page from "./Page";

const isAndroid = /android/i.test(navigator.userAgent);

export default function Setup({ canPickFolder, onSample, onFolder }: { canPickFolder: boolean; onSample: () => Promise<void>; onFolder: () => Promise<void> }) {
  const [error, setError] = useState<string | null>(null);
  const run = (f: () => Promise<void>) => f().catch((e: unknown) => setError(e instanceof Error ? e.message : String(e)));
  const folder = (
    <Button size="large" style={{ width: "100%", minHeight: 52 }} onClick={() => void run(onFolder)}>Choose folder</Button>
  );
  return (
    <Page title="TallyLift" subtitle="Set up" lead="Your sessions and logs are plain files in a folder you own. Pick where they live.">
      <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
        <Button appearance="primary" size="large" style={{ width: "100%", minHeight: 56 }} onClick={() => void run(onSample)}>Use sample data</Button>
        <p style={{ margin: "-6px 2px 0", fontSize: 14 }}>Try the app with a small demo split. Nothing personal is read or sent.</p>
        {canPickFolder && !isAndroid && folder}
        {canPickFolder && isAndroid && (
          <details>
            <summary style={{ minHeight: 48, display: "flex", alignItems: "center", cursor: "pointer" }}>Advanced</summary>
            <p style={{ fontSize: 14 }}>Choosing your own folder is not supported on Android yet. This may fail.</p>
            {folder}
          </details>
        )}
        {error && <p role="alert" style={{ color: "crimson" }}>{error}</p>}
      </div>
    </Page>
  );
}
