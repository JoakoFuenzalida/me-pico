import "fake-indexeddb/auto";
import { afterEach, beforeEach, expect, test } from "vitest";
import { createCatch, listCatches, type CatchFields } from "./catches";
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

const jurel: CatchFields = {
  species_id: "jurel",
  species_other: null,
  quantity: 1,
  caught_at: "2027-01-05T12:30:00.000Z",
  length_cm: null,
  length_source: null,
  weight_g: null,
  weight_source: null,
  released: true,
  notes: "",
};

test("a catch means there was a bite, even if the trip is edited later", async () => {
  const { id } = await createTrip(db, morning);
  await createCatch(db, id, jurel);
  expect(await findTrip(db, id)).toMatchObject({ had_bite: true });
  await updateTrip(db, id, morning);
  expect(await findTrip(db, id)).toMatchObject({ had_bite: true });
});

test("catches move along when the trip changes day, and stay put otherwise", async () => {
  const { id } = await createTrip(db, morning);
  await createCatch(db, id, jurel);
  await updateTrip(db, id, {
    ...morning,
    started_at: "2027-01-05T12:00:00.000Z",
  });
  expect((await listCatches(db, id))[0]?.caught_at).toBe(jurel.caught_at);
  await updateTrip(db, id, nextDay);
  expect((await listCatches(db, id))[0]?.caught_at).toBe(
    "2027-01-06T12:30:00.000Z",
  );
});

test("deleting a trip deletes its catches and photos, and leaves the rest", async () => {
  const trip = await createTrip(db, morning);
  const other = await createTrip(db, morning);
  const fish = await createCatch(db, trip.id, jurel);
  const otherFish = await createCatch(db, other.id, jurel);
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
