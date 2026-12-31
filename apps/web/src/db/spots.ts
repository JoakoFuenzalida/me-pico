import type { Row } from "@me-pico/domain";
import type { LocalDatabase } from "./database";
import { deletePhoto, photosOfSpot } from "./photos";
import { listTripsWithCatches, type TripSummary } from "./trips";
import { remove } from "./write";

export async function listSpots(db: LocalDatabase): Promise<Row<"spots">[]> {
  const spots = await db.spots
    .filter((spot) => spot.deleted_at === null)
    .toArray();
  return spots.sort((a, b) => a.name.localeCompare(b.name, "es"));
}

/** The last one saved: what comes next is usually in the same area. */
export function latestSpot(spots: Row<"spots">[]): Row<"spots"> | null {
  return spots.reduce<Row<"spots"> | null>(
    (latest, spot) =>
      latest && latest.created_at > spot.created_at ? latest : spot,
    null,
  );
}

export async function findSpot(
  db: LocalDatabase,
  id: string,
): Promise<Row<"spots"> | null> {
  const spot = await db.spots.get(id);
  return spot && spot.deleted_at === null ? spot : null;
}

export interface SpotWithHistory {
  spot: Row<"spots">;
  /** Latest first. */
  trips: TripSummary[];
  photos: Row<"photos">[];
}

export async function findSpotPage(
  db: LocalDatabase,
  id: string,
): Promise<SpotWithHistory | null> {
  const spot = await findSpot(db, id);
  if (!spot) return null;
  return {
    spot,
    trips: await listTripsWithCatches(db, id),
    photos: await photosOfSpot(db, id),
  };
}

/** Deletes the spot with its photos, all or nothing. Its trips stay. */
export function deleteSpot(db: LocalDatabase, id: string): Promise<void> {
  return db.transaction(
    "rw",
    ["spots", "photos", "photo_files", "pending"],
    async () => {
      for (const photo of await photosOfSpot(db, id))
        await deletePhoto(db, photo.id);
      await remove(db, "spots", id);
    },
  );
}
