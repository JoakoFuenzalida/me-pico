import type { Draft, Row } from "@me-pico/domain";
import type { LocalDatabase } from "./database";
import { create, remove, update } from "./write";

/** What the catch form fills in. Gear comes later. */
export type CatchFields = Omit<
  Draft<"catches">,
  "trip_id" | "setup_id" | "lure_id" | "rig_weight_g"
>;

/** In the order they were caught. */
export async function listCatches(
  db: LocalDatabase,
  tripId: string,
): Promise<Row<"catches">[]> {
  const catches = await db.catches
    .where({ trip_id: tripId })
    .filter((fish) => fish.deleted_at === null)
    .toArray();
  return catches.sort((a, b) => a.caught_at.localeCompare(b.caught_at));
}

/** A catch means there was a bite, whatever the trip said before. */
export function createCatch(
  db: LocalDatabase,
  tripId: string,
  fields: CatchFields,
): Promise<Row<"catches">> {
  return db.transaction("rw", ["trips", "catches", "pending"], async () => {
    const trip = await db.trips.get(tripId);
    if (!trip) throw new Error(`No trip with id ${tripId}`);
    if (!trip.had_bite) await update(db, "trips", tripId, { had_bite: true });
    return create(db, "catches", {
      ...fields,
      trip_id: tripId,
      setup_id: null,
      lure_id: null,
      rig_weight_g: null,
    });
  });
}

export function updateCatch(
  db: LocalDatabase,
  id: string,
  fields: CatchFields,
): Promise<Row<"catches">> {
  return update(db, "catches", id, fields);
}

/** Deletes the catch with its photos, all or nothing. */
export function deleteCatch(db: LocalDatabase, id: string): Promise<void> {
  return db.transaction("rw", ["catches", "photos", "pending"], async () => {
    const photos = await db.photos
      .where({ catch_id: id })
      .filter((photo) => photo.deleted_at === null)
      .toArray();
    for (const photo of photos) await remove(db, "photos", photo.id);
    await remove(db, "catches", id);
  });
}
