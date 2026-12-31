import { useSyncExternalStore } from "react";
import type { SyncResult } from "./session";

/** How the last sync ended, or that one is running. */
export type Phase = SyncResult | "sending";

let phase: Phase = "done";
const listeners = new Set<() => void>();

export function setPhase(next: Phase): void {
  phase = next;
  for (const listener of listeners) listener();
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  window.addEventListener("online", listener);
  window.addEventListener("offline", listener);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("online", listener);
    window.removeEventListener("offline", listener);
  };
}

export function useSyncPhase(): Phase | "offline" {
  return useSyncExternalStore(subscribe, () =>
    navigator.onLine ? phase : "offline",
  );
}
