import { Button } from "@fluentui/react-components";
import { useSettings } from "./settings";

/** A small confirmation sheet above everything, including the bottom bar. */
export default function ConfirmDialog({ title, text, confirm, danger, alt, onConfirm, onCancel }: { title: string; text: string; confirm: string; danger?: boolean; /** A second way forward, shown above Cancel and the main button. */ alt?: { label: string; run: () => void }; onConfirm: () => void; onCancel: () => void }) {
  const { leftHanded } = useSettings();
  return (
    <div style={{ position: "fixed", inset: 0, zIndex: 90 }}>
      <div onClick={onCancel} style={{ position: "absolute", inset: 0, background: "rgba(0,0,0,.55)" }} />
      <div role="alertdialog" aria-label={title} aria-modal="true" style={{ position: "absolute", left: 12, right: 12, bottom: "calc(16px + env(safe-area-inset-bottom))", background: "var(--colorNeutralBackground1, #fff)", color: "var(--colorNeutralForeground1, #111)", borderRadius: 16, padding: 16 }}>
        <strong style={{ fontSize: 20 }}>{title}</strong>
        <p style={{ margin: "8px 0 14px" }}>{text}</p>
        {alt && <Button size="large" style={{ width: "100%", minHeight: 52, marginBottom: 12 }} onClick={alt.run}>{alt.label}</Button>}
        <div style={{ display: "flex", gap: 14, flexDirection: leftHanded ? "row-reverse" : "row" }}>
          <Button size="large" style={{ flex: 1, minHeight: 52 }} onClick={onCancel}>Cancel</Button>
          <Button appearance="primary" size="large" style={{ flex: 1, minHeight: 52, ...(danger ? { background: "#b3261e", borderColor: "#b3261e" } : {}) }} onClick={onConfirm}>{confirm}</Button>
        </div>
      </div>
    </div>
  );
}
