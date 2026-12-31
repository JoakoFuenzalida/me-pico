import "fake-indexeddb/auto";
import { afterEach, beforeEach, expect, test } from "vitest";
import { createCatch, type CatchFields } from "./catches";
import { openDatabase, type LocalDatabase } from "./database";
import { gearChoices } from "./gearUse";
import { archiveSetup } from "./setups";
import {
  createTrip,
  findTripWithCatches,
  updateTrip,
  type TripFields,
} from "./trips";
import { create, remove } from "./write";

let db: LocalDatabase;
let beach: string;
let pier: string;
let lure: string;

const addSetup = async (name: string) =>
  (
    await create(db, "setups", {
      name,
      rod_id: null,
      reel_id: null,
      line_id: null,
      leader_id: null,
      archived_at: null,
    })
  ).id;

beforeEach(async () => {
  db = openDatabase(crypto.randomUUID());
  beach = await addSetup("Playa");
  pier = await addSetup("Muelle");
  lure = (
    await create(db, "gear_lures", {
      name: "Jighead",
      kind: "jighead",
      brand: null,
      weight_g: 5,
      length_cm: null,
      color: null,
      notes: "",
    })
  ).id;
});
afterEach(() => db.delete());

const tripWith = (setup_id: string | null): TripFields => ({
  setup_id,
  spot_id: null,
  started_at: "2027-01-05T11:00:00.000Z",
  ended_at: null,
  technique: "",
  had_bite: true,
  notes: "",
});
const fishWith = (setup_id: string | null): CatchFields => ({
  setup_id,
  lure_id: lure,
  rig_weight_g: 8,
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
});

test("a new trip starts from the last setup, unless it was archived", async () => {
  expect((await gearChoices(db)).last.setup_id).toBeNull();
  await createTrip(db, tripWith(beach));
  expect((await gearChoices(db)).last.setup_id).toBe(beach);
  await archiveSetup(db, beach);
  const choices = await gearChoices(db);
  expect(choices.last.setup_id).toBeNull();
  expect(choices.setups.map((found) => found.setup.name)).toEqual(["Muelle"]);
});

test("a new catch starts from the trip's setup, then from the last catch", async () => {
  const trip = await createTrip(db, tripWith(beach));
  expect((await gearChoices(db, trip)).last.setup_id).toBe(beach);
  await createCatch(db, trip.id, fishWith(pier));
  expect((await gearChoices(db, trip)).last).toEqual({
    setup_id: pier,
    lure_id: lure,
    rig_weight_g: 8,
  });
  await remove(db, "gear_lures", lure);
  expect((await gearChoices(db, trip)).last).toMatchObject({
    lure_id: null,
    rig_weight_g: null,
  });
});

test("correcting the trip's setup corrects only the catches made with it", async () => {
  const trip = await createTrip(db, tripWith(null));
  const same = await createCatch(db, trip.id, fishWith(null));
  const other = await createCatch(db, trip.id, fishWith(pier));
  await updateTrip(db, trip.id, tripWith(beach));
  expect((await db.catches.get(same.id))?.setup_id).toBe(beach);
  expect((await db.catches.get(other.id))?.setup_id).toBe(pier);

  const gear = (await findTripWithCatches(db, trip.id))?.gear;
  expect([...(gear?.setups.keys() ?? [])].sort()).toEqual([beach, pier].sort());
  expect(gear?.lures.get(lure)?.name).toBe("Jighead");
});
