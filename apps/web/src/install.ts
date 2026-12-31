import { useSyncExternalStore } from "react";

/** Chrome's install event. It is not in TypeScript's DOM types because only Chromium has it. */
interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<unknown>;
}

export type InstallState = "installed" | "promptable" | "ios" | "manual";

let promptEvent: BeforeInstallPromptEvent | null = null;
let installedNow = false;
const listeners = new Set<() => void>();

function notify() {
  for (const listener of listeners) listener();
}

// Registered on load: Chrome can fire this before React mounts anything.
window.addEventListener("beforeinstallprompt", (event) => {
  event.preventDefault();
  promptEvent = event as BeforeInstallPromptEvent;
  notify();
});
window.addEventListener("appinstalled", () => {
  promptEvent = null;
  installedNow = true;
  notify();
});

function isIos() {
  const { userAgent, maxTouchPoints } = navigator;
  // iPads introduce themselves as Macs, but no Mac has a touch screen.
  return (
    /iPhone|iPad|iPod/.test(userAgent) ||
    (/Macintosh/.test(userAgent) && maxTouchPoints > 1)
  );
}

function getState(): InstallState {
  if (installedNow || window.matchMedia("(display-mode: standalone)").matches)
    return "installed";
  if (promptEvent) return "promptable";
  return isIos() ? "ios" : "manual";
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function useInstallState(): InstallState {
  return useSyncExternalStore(subscribe, getState);
}

export async function promptInstall() {
  const event = promptEvent;
  if (!event) return;
  // The browser accepts each event only once. If the person declines, it sends another later.
  promptEvent = null;
  await event.prompt();
  notify();
}
