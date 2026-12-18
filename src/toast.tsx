// One global toast, optionally with an action such as Undo. It survives route changes.
import { useEffect } from "react";
import { Button } from "@fluentui/react-components";
import { create } from "zustand";
import { useSettings } from "./settings";

interface Toast {
  id: number;
  text: string;
  action?: { label: string; run: () => void | Promise<void> };
}
let next = 1;
/** Memory only: a toast never outlives the app run. */
export const useToastStore = create<{ toast: Toast | null }>()(() => ({ toast: null }));

export function showToast(text: string, action?: Toast["action"]): void {
  useToastStore.setState({ toast: action ? { id: next++, text, action } : { id: next++, text } });
}
export function dismissToast(): void {
  useToastStore.setState({ toast: null });
}

export function ToastHost({ dark, bottom }: { dark: boolean; bottom: string }) {
  const toast = useToastStore((s) => s.toast);
  const { leftHanded } = useSettings();
  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => useToastStore.getState().toast?.id === toast.id && dismissToast(), 7000);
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
