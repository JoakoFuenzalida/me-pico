import "fake-indexeddb/auto";
import type { Draft } from "@me-pico/domain";
import { afterEach, beforeEach, expect, test } from "vitest";
import {
  createCatch,
  listCatches,
  updateCatch,
  type CatchFields,
} from "./catches";
import { openDatabase, type LocalDatabase } from "./database";
import type { NewPhoto } from "./photos";
import { listSpots } from "./spots";
import {
  createTrip,
  deleteTrip,
  findTrip,
  findTripWithCatches,
  listTrips,
  updateTrip,
  type TripFields,
} from "./trips";
import { remove } from "./write";

let db: LocalDatabase;

beforeEach(() => {
  db = openDatabase(crypto.randomUUID());
});
afterEach(() => db.delete());

const morning: TripFields = {
  spot_id: null,
  setup_id: null,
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
  setup_id: null,
  lure_id: null,
  rig_weight_g: null,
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

const picture = (name: string): NewPhoto => ({ name, blob: new Blob([name]) });

test("a catch keeps, changes or loses its photo as asked", async () => {
  const trip = await createTrip(db, morning);
  const { id } = await createCatch(db, trip.id, jurel, picture("a.jpg"));
  const photoName = async () =>
    (await findTripWithCatches(db, trip.id))?.photos.get(id)?.original_name;

  await updateCatch(db, id, jurel);
  expect(await photoName()).toBe("a.jpg");

  await updateCatch(db, id, jurel, picture("b.jpg"));
  expect(await photoName()).toBe("b.jpg");
  // The old picture is gone, not just hidden: it takes up space.
  expect(await db.photo_files.count()).toBe(1);

  await updateCatch(db, id, jurel, null);
  expect(await photoName()).toBeUndefined();
  expect(await db.photo_files.count()).toBe(0);
});

test("if the picture does not fit, the catch is not half saved", async () => {
  const trip = await createTrip(db, morning);
  db.photo_files.hook("creating", () => {
    throw new Error("disk full");
  });
  await expect(
    createCatch(db, trip.id, jurel, picture("a.jpg")),
  ).rejects.toThrow("disk full");
  expect(await db.catches.count()).toBe(0);
  expect(await db.photos.count()).toBe(0);
});

test("deleting a trip deletes its catches and photos, and leaves the rest", async () => {
  const trip = await createTrip(db, morning);
  const other = await createTrip(db, morning);
  const fish = await createCatch(db, trip.id, jurel, picture("a.jpg"));
  const otherFish = await createCatch(db, other.id, jurel);

  await deleteTrip(db, trip.id);

  expect(await findTrip(db, trip.id)).toBeNull();
  expect((await listTrips(db)).map((row) => row.id)).toEqual([other.id]);
  expect((await db.catches.get(fish.id))?.deleted_at).not.toBeNull();
  expect((await db.photos.toArray())[0]?.deleted_at).toEqual(
    expect.any(String),
  );
  expect(await db.photo_files.count()).toBe(0);
  expect((await db.catches.get(otherFish.id))?.deleted_at).toBeNull();
});

const rocks: Draft<"spots"> = {
  name: "Roca inventada",
  kind: "rocks",
  lat: -30,
  lng: -72,
  source: "gps",
  accuracy_m: 8,
  notes: "",
};

test("a spot marked from the trip is saved with it, or not at all", async () => {
  const { id } = await createTrip(db, morning, rocks);
  expect((await findTripWithCatches(db, id))?.spot?.name).toBe(rocks.name);

  const invalid = { ...morning, ended_at: "2027-01-05T10:00:00.000Z" };
  await expect(createTrip(db, invalid, rocks)).rejects.toThrow();
  expect(await listSpots(db)).toHaveLength(1);
});

test("a trip keeps its place after the spot is deleted", async () => {
  const { id, spot_id } = await createTrip(db, morning, rocks);
  await remove(db, "spots", spot_id ?? "");
  expect(await listSpots(db)).toEqual([]);
  expect((await findTripWithCatches(db, id))?.spot?.name).toBe(rocks.name);
});
