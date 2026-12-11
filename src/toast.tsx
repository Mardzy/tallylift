// One global toast, optionally with an action such as Undo. It survives route changes.
import { useEffect, useSyncExternalStore } from "react";
import { Button } from "@fluentui/react-components";
import { useSettings } from "./settings";

interface Toast {
  id: number;
  text: string;
  action?: { label: string; run: () => void | Promise<void> };
}
let current: Toast | null = null;
let next = 1;
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());

export function showToast(text: string, action?: Toast["action"]): void {
  current = action ? { id: next++, text, action } : { id: next++, text };
  emit();
}
export function dismissToast(): void {
  current = null;
  emit();
}

export function ToastHost({ dark, bottom }: { dark: boolean; bottom: string }) {
  const toast = useSyncExternalStore((cb) => (listeners.add(cb), () => void listeners.delete(cb)), () => current);
  const { leftHanded } = useSettings();
  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => current?.id === toast.id && dismissToast(), 7000);
    return () => clearTimeout(t);
  }, [toast]);
  if (!toast) return null;
  return (
    <div role="status" aria-label="Notification" style={{ position: "fixed", left: 12, right: 12, bottom, zIndex: 80, display: "flex", flexDirection: leftHanded ? "row-reverse" : "row", alignItems: "center", justifyContent: "space-between", gap: 12, padding: "6px 6px 6px 16px", borderRadius: 10, background: dark ? "#3a3a3a" : "#222", color: "#fff", font: "600 16px Barlow, system-ui, sans-serif" }}>
      <span>{toast.text}</span>
      {toast.action && (
        <Button size="large" style={{ minHeight: 48, minWidth: 72 }} onClick={() => { const run = toast.action?.run; dismissToast(); void run?.(); }}>{toast.action.label}</Button>
      )}
    </div>
  );
}
