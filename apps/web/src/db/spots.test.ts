import "fake-indexeddb/auto";
import type { Draft } from "@me-pico/domain";
import { afterEach, beforeEach, expect, test } from "vitest";
import { createCatch } from "./catches";
import { openDatabase, type LocalDatabase } from "./database";
import { addSpotPhoto, deletePhoto } from "./photos";
import { deleteSpot, findSpotPage } from "./spots";
import { createTrip, findTripWithCatches, type TripFields } from "./trips";
import { create } from "./write";

let db: LocalDatabase;

beforeEach(() => {
  db = openDatabase(crypto.randomUUID());
});
afterEach(() => db.delete());

const pier: Draft<"spots"> = {
  name: "Muelle inventado",
  kind: "pier",
  lat: -30,
  lng: -72,
  source: "pin",
  accuracy_m: null,
  notes: "",
};
const tripTo = (spot_id: string | null): TripFields => ({
  spot_id,
  setup_id: null,
  started_at: "2027-01-05T11:00:00.000Z",
  ended_at: null,
  technique: "",
  had_bite: false,
  notes: "",
});
const picture = (name: string) => ({ name, blob: new Blob([name]) });

test("a spot shows only its own trips and photos", async () => {
  const { id } = await create(db, "spots", pier);
  const other = await create(db, "spots", pier);
  const trip = await createTrip(db, tripTo(id));
  await createTrip(db, tripTo(other.id));
  await createTrip(db, tripTo(null));
  await createCatch(
    db,
    trip.id,
    {
      setup_id: null,
      lure_id: null,
      rig_weight_g: null,
      species_id: "trachurus-murphyi",
      species_other: null,
      quantity: 1,
      caught_at: "2027-01-05T11:30:00.000Z",
      length_cm: null,
      length_source: null,
      weight_g: null,
      weight_source: null,
      released: true,
      notes: "",
    },
    picture("fish.jpg"),
  );
  await addSpotPhoto(db, id, picture("a.jpg"));
  await addSpotPhoto(db, other.id, picture("b.jpg"));

  const page = await findSpotPage(db, id);
  expect(page?.trips.map((row) => row.trip.id)).toEqual([trip.id]);
  expect(page?.trips[0]?.catches).toHaveLength(1);
  expect(page?.photos.map((photo) => photo.original_name)).toEqual(["a.jpg"]);
});

test("deleting a photo frees its space", async () => {
  const { id } = await create(db, "spots", pier);
  await addSpotPhoto(db, id, picture("a.jpg"));
  const [photo] = (await findSpotPage(db, id))?.photos ?? [];
  await deletePhoto(db, photo?.id ?? "");
  expect((await findSpotPage(db, id))?.photos).toEqual([]);
  expect(await db.photo_files.count()).toBe(0);
});

test("deleting a spot deletes its photos and keeps its trips", async () => {
  const { id } = await create(db, "spots", pier);
  const trip = await createTrip(db, tripTo(id));
  await addSpotPhoto(db, id, picture("a.jpg"));
  await deleteSpot(db, id);
  expect(await findSpotPage(db, id)).toBeNull();
  expect(await db.photo_files.count()).toBe(0);
  expect((await findTripWithCatches(db, trip.id))?.spot?.name).toBe(pier.name);
});
