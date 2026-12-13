// The user's Anthropic API key, kept on this device only (never in the data folder, which syncs).
import { useSyncExternalStore } from "react";

const KEY = "tallylift.anthropicKey";
const listeners = new Set<() => void>();

export const getApiKey = (): string => localStorage.getItem(KEY) ?? "";
export function setApiKey(value: string): void {
  const v = value.trim();
  if (v) localStorage.setItem(KEY, v);
  else localStorage.removeItem(KEY);
  listeners.forEach((l) => l());
}
export const useApiKey = (): string => useSyncExternalStore((cb) => (listeners.add(cb), () => void listeners.delete(cb)), getApiKey);
/** For display: the last four characters only. */
export const maskKey = (k: string): string => (k ? `•••• ${k.slice(-4)}` : "Not set");
