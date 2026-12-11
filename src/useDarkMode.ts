import { useSyncExternalStore } from "react";

const query = "(prefers-color-scheme: dark)";
const subscribe = (cb: () => void): (() => void) => {
  const mq = matchMedia(query);
  mq.addEventListener("change", cb);
  return () => mq.removeEventListener("change", cb);
};

/** True while the device is in dark mode; follows changes live. */
export default function useDarkMode(): boolean {
  return useSyncExternalStore(subscribe, () => matchMedia(query).matches);
}
