import type { SupabaseClient } from "@supabase/supabase-js";
import { liveQuery } from "dexie";
import type { LocalDatabase } from "../db/database";
import { upload } from "./upload";

const FIRST_WAIT_MS = 5_000;
const LONGEST_WAIT_MS = 5 * 60_000;

/**
 * Uploads when the app opens or comes back to the screen, when the signal returns, after each
 * save, and again a while after a failure. Not in the background: iPhone cannot.
 */
export function startSync(db: LocalDatabase, cloud: SupabaseClient): void {
  let isWaiting = false;
  let failures = 0;
  let timer: ReturnType<typeof setTimeout> | undefined;

  const sync = () => {
    if (isWaiting || !navigator.onLine) return;
    isWaiting = true;
    // One at a time, even with two tabs open.
    void navigator.locks.request("me-pico-sync", async () => {
      isWaiting = false;
      clearTimeout(timer);
      const result = await upload(db, cloud).catch((error: unknown) => {
        console.error(error);
        return "retry";
      });
      failures = result === "retry" ? failures + 1 : 0;
      if (failures === 0) return;
      const wait = FIRST_WAIT_MS * 2 ** (failures - 1);
      timer = setTimeout(sync, Math.min(wait, LONGEST_WAIT_MS));
    });
  };

  window.addEventListener("online", sync);
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "visible") sync();
  });
  // Also runs at the start, and after signing in.
  liveQuery(async () => ({
    account: await db.account.count(),
    marks: await db.pending.toArray(),
  })).subscribe(({ account, marks }) => {
    // Those with an error wait for the next opening, or for an edit.
    if (account > 0 && marks.some(({ error }) => !error)) sync();
  });
}
