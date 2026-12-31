import type { Row } from "@me-pico/domain";
import type { LocalDatabase } from "./database";
import { create, remove } from "./write";

/** A picture ready to keep: small, and without its location. */
export interface NewPhoto {
  name: string;
  blob: Blob;
}

export async function photosByCatch(
  db: LocalDatabase,
  catchIds: string[],
): Promise<Map<string, Row<"photos">>> {
  const photos = await db.photos
    .where("catch_id")
    .anyOf(catchIds)
    .filter((photo) => photo.deleted_at === null)
    .toArray();
  return new Map(photos.map((photo) => [photo.catch_id ?? "", photo]));
}

/** Each catch has one photo, or none. Runs inside the transaction that saves the catch. */
export async function setPhoto(
  db: LocalDatabase,
  catchId: string,
  photo: NewPhoto | null,
): Promise<void> {
  await deletePhotos(db, catchId);
  if (!photo) return;
  const { id } = await create(db, "photos", {
    catch_id: catchId,
    spot_id: null,
    original_name: photo.name,
    uploaded_at: null,
  });
  await db.photo_files.put({ id, blob: photo.blob });
}

/** The row stays, marked, for the cloud to find out. The picture goes, to free its space. */
export async function deletePhotos(
  db: LocalDatabase,
  catchId: string,
): Promise<void> {
  for (const { id } of (await photosByCatch(db, [catchId])).values()) {
    await remove(db, "photos", id);
    await db.photo_files.delete(id);
  }
}
