import {
  chileanDay,
  moveWithTrip,
  nextFichaCode,
  type Draft,
  type Row,
} from "@me-pico/domain";
import type { LocalDatabase } from "./database";
import { deleteCatch, listCatches } from "./catches";
import { usedGear, type UsedGear } from "./gearUse";
import { photosByCatch } from "./photos";
import { create, remove, update } from "./write";

/** What the trip form fills in. The code comes from the day. */
export type TripFields = Pick<
  Draft<"trips">,
  | "spot_id"
  | "setup_id"
  | "started_at"
  | "ended_at"
  | "technique"
  | "had_bite"
  | "notes"
>;

export function listTrips(db: LocalDatabase): Promise<Row<"trips">[]> {
  return db.trips
    .orderBy("started_at")
    .reverse()
    .filter((trip) => trip.deleted_at === null)
    .toArray();
}

export interface TripSummary {
  trip: Row<"trips">;
  catches: Row<"catches">[];
  /** Even if it was deleted later: the trip still happened there. */
  spot: Row<"spots"> | undefined;
}

export interface TripWithCatches extends TripSummary {
  /** By the id of their catch. */
  photos: Map<string, Row<"photos">>;
  gear: UsedGear;
}

/** Latest trips first, each with its catches in order. All of them, or those of one spot. */
export async function listTripsWithCatches(
  db: LocalDatabase,
  spotId?: string,
): Promise<TripSummary[]> {
  const all = await listTrips(db);
  const trips = spotId ? all.filter((trip) => trip.spot_id === spotId) : all;
  return Promise.all(
    trips.map(async (trip) => ({
      trip,
      catches: await listCatches(db, trip.id),
      spot: await spotOf(db, trip),
    })),
  );
}

export async function findTripWithCatches(
  db: LocalDatabase,
  id: string,
): Promise<TripWithCatches | null> {
  const trip = await findTrip(db, id);
  if (!trip) return null;
  const catches = await listCatches(db, id);
  const photos = await photosByCatch(
    db,
    catches.map((fish) => fish.id),
  );
  return {
    trip,
    catches,
    photos,
    spot: await spotOf(db, trip),
    gear: await usedGear(db, [trip, ...catches]),
  };
}

function spotOf(db: LocalDatabase, trip: Row<"trips">) {
  return trip.spot_id ? db.spots.get(trip.spot_id) : undefined;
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
  newSpot?: Draft<"spots"> | null,
): Promise<Row<"trips">> {
  return db.transaction("rw", ["trips", "spots", "pending"], async () =>
    create(db, "trips", {
      ...(await withSpot(db, fields, newSpot)),
      code: await nextCode(db, fields.started_at),
    }),
  );
}

/** A spot marked from the trip form is saved with the trip, or not at all. */
async function withSpot(
  db: LocalDatabase,
  fields: TripFields,
  newSpot: Draft<"spots"> | null | undefined,
): Promise<TripFields> {
  if (!newSpot) return fields;
  return { ...fields, spot_id: (await create(db, "spots", newSpot)).id };
}

/**
 * Catches move along when the trip changes day, and they imply there was a bite.
 * Those made with the trip's setup follow it when it is corrected.
 */
export function updateTrip(
  db: LocalDatabase,
  id: string,
  fields: TripFields,
  newSpot?: Draft<"spots"> | null,
): Promise<Row<"trips">> {
  return db.transaction(
    "rw",
    ["trips", "catches", "spots", "pending"],
    async () => {
      const before = await db.trips.get(id);
      if (!before) throw new Error(`No trip with id ${id}`);
      const from = new Date(before.started_at);
      const to = new Date(fields.started_at);
      const sameDay = chileanDay(from) === chileanDay(to);
      const catches = await listCatches(db, id);
      const sameSetup = before.setup_id === fields.setup_id;
      for (const fish of catches) {
        const caught_at = moveWithTrip(new Date(fish.caught_at), from, to);
        const follows = !sameSetup && fish.setup_id === before.setup_id;
        if (sameDay && !follows) continue;
        await update(db, "catches", fish.id, {
          ...(!sameDay && { caught_at: caught_at.toISOString() }),
          ...(follows && { setup_id: fields.setup_id }),
        });
      }
      return update(db, "trips", id, {
        ...(await withSpot(db, fields, newSpot)),
        had_bite: fields.had_bite || catches.length > 0,
        code: sameDay ? before.code : await nextCode(db, fields.started_at),
      });
    },
  );
}

/** Deletes the trip with its catches and their photos, all or nothing. */
export function deleteTrip(db: LocalDatabase, id: string): Promise<void> {
  return db.transaction(
    "rw",
    ["trips", "catches", "photos", "photo_files", "pending"],
    async () => {
      for (const fish of await listCatches(db, id))
        await deleteCatch(db, fish.id);
      await remove(db, "trips", id);
    },
  );
}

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
