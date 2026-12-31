import "fake-indexeddb/auto";
import { afterEach, beforeEach, expect, test } from "vitest";
import { openDatabase, type LocalDatabase } from "./database";
import {
  createTrip,
  deleteTrip,
  findTrip,
  listTrips,
  updateTrip,
  type TripFields,
} from "./trips";
import { create } from "./write";

let db: LocalDatabase;

beforeEach(() => {
  db = openDatabase(crypto.randomUUID());
});
afterEach(() => db.delete());

const morning: TripFields = {
  started_at: "2027-01-05T11:00:00.000Z",
  ended_at: null,
  technique: "Spinning",
  had_bite: false,
  notes: "",
};
const nextDay = { ...morning, started_at: "2027-01-06T11:00:00.000Z" };

test("numbers trips by day and lists the latest first", async () => {
  const codes = [
    (await createTrip(db, morning)).code,
    (await createTrip(db, morning)).code,
    (await createTrip(db, nextDay)).code,
  ];
  expect(codes).toEqual(["2027-01-05-1", "2027-01-05-2", "2027-01-06-1"]);
  expect((await listTrips(db))[0]?.code).toBe("2027-01-06-1");
});

test("a trip gets a new code only when it moves to another day", async () => {
  const { id } = await createTrip(db, morning);
  await createTrip(db, nextDay);

  const sameDay = await updateTrip(db, id, { ...morning, had_bite: true });
  expect(sameDay).toMatchObject({ code: "2027-01-05-1", had_bite: true });
  expect((await updateTrip(db, id, nextDay)).code).toBe("2027-01-06-2");
});

test("deleting a trip deletes its catches and photos, and leaves the rest", async () => {
  const trip = await createTrip(db, morning);
  const other = await createTrip(db, morning);
  const fishOf = (trip_id: string) =>
    create(db, "catches", {
      trip_id,
      species_id: "jurel",
      species_other: null,
      quantity: 1,
      caught_at: morning.started_at,
      length_cm: null,
      length_source: null,
      weight_g: null,
      weight_source: null,
      setup_id: null,
      lure_id: null,
      rig_weight_g: null,
      released: true,
      notes: "",
    });
  const fish = await fishOf(trip.id);
  const otherFish = await fishOf(other.id);
  const photo = await create(db, "photos", {
    catch_id: fish.id,
    spot_id: null,
    original_name: "jurel.jpg",
    uploaded_at: null,
  });

  await deleteTrip(db, trip.id);

  expect(await findTrip(db, trip.id)).toBeNull();
  expect((await listTrips(db)).map((row) => row.id)).toEqual([other.id]);
  expect((await db.catches.get(fish.id))?.deleted_at).not.toBeNull();
  expect((await db.photos.get(photo.id))?.deleted_at).not.toBeNull();
  expect((await db.catches.get(otherFish.id))?.deleted_at).toBeNull();
});
