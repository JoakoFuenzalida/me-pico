import type { SupabaseClient } from "@supabase/supabase-js";
import type { LocalDatabase } from "../db/database";
import {
  keepPicture,
  markInCloud,
  photosToBring,
  photosToDiscard,
  photosToUpload,
} from "../db/photos";
import {
  attempt,
  checkOwner,
  isTemporary,
  timeout,
  Unreachable,
  type SyncResult,
} from "./session";

/** Those the cloud turned down wait for the next opening. */
export async function hasPhotosToSend(db: LocalDatabase): Promise<boolean> {
  const files = await photosToUpload(db);
  return files.some(({ error }) => !error);
}

/**
 * Sends the pictures that are only here, and takes out of the cloud those of deleted photos.
 * Their rows are left pending, to go up in the next round.
 */
export function syncPhotos(
  db: LocalDatabase,
  cloud: SupabaseClient,
): Promise<SyncResult> {
  return attempt(async () => {
    const bucket = cloud.storage.from("photos");
    for (const { id, blob } of await photosToUpload(db)) {
      const path = `${await checkOwner(db, cloud)}/${id}`;
      // upsert: if the answer got lost, sending it again changes nothing.
      const options = { contentType: blob.type, upsert: true };
      const { error } = await bucket.upload(path, blob, options);
      if (!error) await markInCloud(db, id, true);
      else if (isTemporary(error.status ?? 0))
        throw new Unreachable(error.message);
      else await db.photo_files.update(id, { error: error.message });
    }
    for (const id of await photosToDiscard(db)) {
      const path = `${await checkOwner(db, cloud)}/${id}`;
      const { error } = await bucket.remove([path]);
      if (error) throw new Unreachable(error.message);
      await markInCloud(db, id, false);
    }
  });
}

/** Asked for when someone looks at it. Answers whether it arrived. */
export async function downloadPhoto(
  db: LocalDatabase,
  cloud: SupabaseClient,
  id: string,
): Promise<boolean> {
  const result = await attempt(async () => {
    const path = `${await checkOwner(db, cloud)}/${id}`;
    const { data, error } = await cloud.storage
      .from("photos")
      .download(path, {}, { signal: timeout() });
    if (error) throw new Unreachable(error.message);
    await keepPicture(db, id, data);
  });
  return result === "done";
}

/** As many as arrive, for a backup. After a few failures in a row it is the signal: enough. */
export async function downloadMissing(
  db: LocalDatabase,
  cloud: SupabaseClient,
): Promise<void> {
  let failures = 0;
  for (const id of await photosToBring(db)) {
    failures = (await downloadPhoto(db, cloud, id)) ? 0 : failures + 1;
    if (failures === 3) return;
  }
}
