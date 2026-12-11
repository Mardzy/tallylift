import { useSyncExternalStore } from "react";
import { useSettings } from "./settings";

const query = "(prefers-color-scheme: dark)";
const subscribe = (cb: () => void): (() => void) => {
  const mq = matchMedia(query);
  mq.addEventListener("change", cb);
  return () => mq.removeEventListener("change", cb);
};

/** True in dark mode: the Settings choice, or (for "Follow system") the device; follows changes live. */
export default function useDarkMode(): boolean {
  const { theme } = useSettings();
  const system = useSyncExternalStore(subscribe, () => matchMedia(query).matches);
  return theme === "dark" || (theme === "system" && system);
}
