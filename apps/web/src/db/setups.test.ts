import "fake-indexeddb/auto";
import { afterEach, beforeEach, expect, test } from "vitest";
import { openDatabase, type LocalDatabase } from "./database";
import { findSetup, listSetups, updateSetup, type SetupFields } from "./setups";
import { create, remove } from "./write";

let db: LocalDatabase;
let fields: SetupFields;
let otherRod: string;

const addRod = async (name: string) =>
  (
    await create(db, "gear_rods", {
      name,
      length_cm: null,
      lure_min_g: null,
      lure_max_g: null,
      notes: "",
    })
  ).id;

beforeEach(async () => {
  db = openDatabase(crypto.randomUUID());
  otherRod = await addRod("Otra caña");
  fields = {
    name: "Playa",
    rod_id: await addRod("Caña de playa"),
    reel_id: null,
    line_id: null,
    leader_id: null,
  };
});
afterEach(() => db.delete());

const addSetup = async () =>
  (await create(db, "setups", { ...fields, archived_at: null })).id;

const tripWith = (setup_id: string) =>
  create(db, "trips", {
    setup_id,
    spot_id: null,
    code: "2027-01-05-1",
    started_at: "2027-01-05T11:00:00.000Z",
    ended_at: null,
    technique: "",
    had_bite: false,
    notes: "",
  });

test("a setup nobody used changes in place", async () => {
  const id = await addSetup();
  const saved = await updateSetup(db, id, { ...fields, rod_id: otherRod });
  expect(saved.id).toBe(id);
  expect(await listSetups(db)).toHaveLength(1);
});

test("a used setup is archived, and the change goes to a copy", async () => {
  const id = await addSetup();
  await tripWith(id);
  const copy = await updateSetup(db, id, { ...fields, rod_id: otherRod });

  expect(copy.id).not.toBe(id);
  expect(copy.archived_at).toBeNull();
  const before = await findSetup(db, id);
  expect(before?.rod?.name).toBe("Caña de playa");
  expect(before?.setup.archived_at).not.toBeNull();
});

test("a used setup can be renamed, and trips deleted do not count", async () => {
  const id = await addSetup();
  const trip = await tripWith(id);
  expect((await updateSetup(db, id, { ...fields, name: "Roca" })).id).toBe(id);
  expect((await findSetup(db, id))?.used).toBe(true);

  await remove(db, "trips", trip.id);
  expect((await findSetup(db, id))?.used).toBe(false);
});

test("a setup still names a piece deleted later", async () => {
  const id = await addSetup();
  await remove(db, "gear_rods", fields.rod_id ?? "");
  expect((await findSetup(db, id))?.rod?.name).toBe("Caña de playa");
});
