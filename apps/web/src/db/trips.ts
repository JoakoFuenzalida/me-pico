import {
  chileanDay,
  nextFichaCode,
  type Draft,
  type Row,
} from "@me-pico/domain";
import type { LocalDatabase } from "./database";
import { create, remove, update } from "./write";

/** What the trip form fills in. The code comes from the day. */
export type TripFields = Pick<
  Draft<"trips">,
  "started_at" | "ended_at" | "technique" | "had_bite" | "notes"
>;

export function listTrips(db: LocalDatabase): Promise<Row<"trips">[]> {
  return db.trips
    .orderBy("started_at")
    .reverse()
    .filter((trip) => trip.deleted_at === null)
    .toArray();
}

export async function findTrip(
  db: LocalDatabase,
  id: string,
): Promise<Row<"trips"> | null> {
  const trip = await db.trips.get(id);
  return trip && trip.deleted_at === null ? trip : null;
}

export function createTrip(
  db: LocalDatabase,
  fields: TripFields,
): Promise<Row<"trips">> {
  return db.transaction("rw", ["trips", "pending"], async () =>
    create(db, "trips", {
      ...fields,
      code: await nextCode(db, fields.started_at),
      spot_id: null,
      setup_id: null,
    }),
  );
}

export function updateTrip(
  db: LocalDatabase,
  id: string,
  fields: TripFields,
): Promise<Row<"trips">> {
  return db.transaction("rw", ["trips", "pending"], async () => {
    const before = await db.trips.get(id);
    const sameDay =
      before &&
      chileanDay(new Date(before.started_at)) ===
        chileanDay(new Date(fields.started_at));
    const code = sameDay ? before.code : await nextCode(db, fields.started_at);
    return update(db, "trips", id, { ...fields, code });
  });
}

/** Deletes the trip with its catches and their photos, all or nothing. */
export function deleteTrip(db: LocalDatabase, id: string): Promise<void> {
  return db.transaction(
    "rw",
    ["trips", "catches", "photos", "pending"],
    async () => {
      const catches = await db.catches.where({ trip_id: id }).toArray();
      const photos = await db.photos
        .where("catch_id")
        .anyOf(catches.map((fish) => fish.id))
        .toArray();
      for (const photo of photos.filter(isAlive))
        await remove(db, "photos", photo.id);
      for (const fish of catches.filter(isAlive))
        await remove(db, "catches", fish.id);
      await remove(db, "trips", id);
    },
  );
}

const isAlive = (row: { deleted_at: string | null }) => row.deleted_at === null;

async function nextCode(
  db: LocalDatabase,
  started_at: string,
): Promise<string> {
  const trips = await db.trips.toArray();
  return nextFichaCode(
    new Date(started_at),
    trips.map((trip) => trip.code),
  );
}
