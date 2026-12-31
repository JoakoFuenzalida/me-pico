import "fake-indexeddb/auto";
import { Dexie } from "dexie";
import { expect, test } from "vitest";
import { openDatabase } from "./database";

test("a phone with the first version keeps its data after updating", async () => {
  const name = crypto.randomUUID();
  const before = new Dexie(name);
  before.version(1).stores({
    trips: "id, started_at, spot_id",
    pending: "[table+id]",
  });
  await before.table("trips").put({ id: "a", notes: "Roca inventada" });
  await before.table("pending").put({ table: "trips", id: "a", change: "x" });
  before.close();

  const after = openDatabase(name);
  expect(await after.trips.get("a")).toMatchObject({ notes: "Roca inventada" });
  expect(await after.pending.count()).toBe(1);
  expect(await after.photo_files.count()).toBe(0);
  expect(await after.account.count()).toBe(0);
  expect(await after.map_zones.count()).toBe(0);
  expect(await after.map_files.count()).toBe(0);
  await after.delete();
});
