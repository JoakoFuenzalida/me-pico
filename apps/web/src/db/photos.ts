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

/** In the order they were added. */
export async function photosOfSpot(
  db: LocalDatabase,
  spotId: string,
): Promise<Row<"photos">[]> {
  const photos = await db.photos
    .where({ spot_id: spotId })
    .filter((photo) => photo.deleted_at === null)
    .toArray();
  return photos.sort((a, b) => a.created_at.localeCompare(b.created_at));
}

/** Each catch has one photo, or none. */
export function setPhoto(
  db: LocalDatabase,
  catchId: string,
  photo: NewPhoto | null,
): Promise<void> {
  return db.transaction("rw", tables, async () => {
    await deletePhotos(db, catchId);
    if (photo) await keep(db, photo, { catch_id: catchId, spot_id: null });
  });
}

/** A spot can have many. */
export function addSpotPhoto(
  db: LocalDatabase,
  spotId: string,
  photo: NewPhoto,
): Promise<void> {
  return keep(db, photo, { catch_id: null, spot_id: spotId });
}

const tables = ["photos", "photo_files", "pending"];

function keep(
  db: LocalDatabase,
  photo: NewPhoto,
  subject: Pick<Row<"photos">, "catch_id" | "spot_id">,
): Promise<void> {
  return db.transaction("rw", tables, async () => {
    const { id } = await create(db, "photos", {
      ...subject,
      original_name: photo.name,
      uploaded_at: null,
    });
    await db.photo_files.put({ id, blob: photo.blob });
  });
}

/** Deletes the photo of a catch, if it has one. */
export async function deletePhotos(
  db: LocalDatabase,
  catchId: string,
): Promise<void> {
  for (const { id } of (await photosByCatch(db, [catchId])).values())
    await deletePhoto(db, id);
}

/** The row stays, marked, for the cloud to find out. The picture goes, to free its space. */
export function deletePhoto(db: LocalDatabase, id: string): Promise<void> {
  return db.transaction("rw", tables, async () => {
    await remove(db, "photos", id);
    await db.photo_files.delete(id);
  });
}
