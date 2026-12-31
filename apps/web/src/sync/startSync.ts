import type { SupabaseClient } from "@supabase/supabase-js";
import { liveQuery } from "dexie";
import type { LocalDatabase } from "../db/database";
import { download } from "./download";
import { hasPhotosToSend, syncPhotos } from "./photos";
import type { SyncResult } from "./session";
import { setPhase } from "./status";
import { upload } from "./upload";

const FIRST_WAIT_MS = 5_000;
const LONGEST_WAIT_MS = 5 * 60_000;

let current: (() => void) | undefined;

/** For the button. */
export const syncNow = () => current?.();

/**
 * Uploads after each save. Uploads and downloads when the app opens or comes back to the
 * screen, when the signal returns and after signing in. If it fails, again after a while.
 * Not in the background: iPhone cannot.
 */
export function startSync(db: LocalDatabase, cloud: SupabaseClient): void {
  let isWaiting = false;
  let wantsDownload = true;
  let failures = 0;
  let timer: ReturnType<typeof setTimeout> | undefined;

  /** Up first: what is pending here is settled before looking at what came from elsewhere. */
  const run = async (): Promise<SyncResult> => {
    const uploaded = await upload(db, cloud);
    if (uploaded !== "done") return uploaded;
    // Before sending a photo, look if it was deleted in another phone.
    if (await hasPhotosToSend(db)) wantsDownload = true;
    if (!wantsDownload) return "done";
    wantsDownload = false;
    let result = await download(db, cloud);
    if (result === "done") result = await syncPhotos(db, cloud);
    if (result !== "done") wantsDownload = true;
    return result;
  };

  const sync = () => {
    if (isWaiting || !navigator.onLine) return;
    isWaiting = true;
    // One at a time, even with two tabs open.
    void navigator.locks.request("me-pico-sync", async () => {
      isWaiting = false;
      clearTimeout(timer);
      setPhase("sending");
      const result = await run().catch((error: unknown) => {
        console.error(error);
        wantsDownload = true;
        return "retry" as const;
      });
      if (result === "done") await noteSynced(db);
      setPhase(result);
      failures = result === "retry" ? failures + 1 : 0;
      if (failures === 0) return;
      const wait = FIRST_WAIT_MS * 2 ** (failures - 1);
      timer = setTimeout(sync, Math.min(wait, LONGEST_WAIT_MS));
    });
  };
  const syncBothWays = () => {
    wantsDownload = true;
    sync();
  };

  current = syncBothWays;
  window.addEventListener("online", syncBothWays);
  // Also after a session that had expired: the owner is the same.
  cloud.auth.onAuthStateChange((event) => {
    if (event === "SIGNED_IN") syncBothWays();
  });
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "visible") syncBothWays();
  });

  let owner: string | undefined;
  liveQuery(async () => ({
    account: await db.account.toCollection().first(),
    marks: await db.pending.toArray(),
  })).subscribe(({ account, marks }) => {
    // When the app opens, and after signing in.
    const isNew = account !== undefined && account.id !== owner;
    owner = account?.id;
    if (isNew) syncBothWays();
    // Those with an error wait for the next opening, or for an edit.
    else if (account && marks.some(({ error }) => !error)) sync();
  });
}

async function noteSynced(db: LocalDatabase): Promise<void> {
  const synced_at = new Date().toISOString();
  await db.account.toCollection().modify({ synced_at });
}
