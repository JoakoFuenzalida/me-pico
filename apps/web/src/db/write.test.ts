import "fake-indexeddb/auto";
import type { Draft } from "@me-pico/domain";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { openDatabase, type LocalDatabase } from "./database";
import { create, remove, update } from "./write";

let db: LocalDatabase;

beforeEach(() => {
  db = openDatabase(crypto.randomUUID());
});
afterEach(async () => {
  vi.useRealTimers();
  await db.delete();
});

const spot: Draft<"spots"> = {
  name: "Muelle inventado",
  kind: "pier",
  lat: -30,
  lng: -72,
  source: "pin",
  accuracy_m: null,
  notes: "",
};

test("saving writes the row and its pending mark", async () => {
  const saved = await create(db, "spots", spot);
  expect(await db.spots.get(saved.id)).toEqual(saved);
  expect(await db.pending.toArray()).toMatchObject([
    { table: "spots", id: saved.id },
  ]);
});

test("if the mark cannot be written, the row is not saved either", async () => {
  db.pending.hook("creating", () => {
    throw new Error("disk full");
  });
  await expect(create(db, "spots", spot)).rejects.toThrow("disk full");
  expect(await db.spots.count()).toBe(0);
});

test("an invalid row leaves nothing behind", async () => {
  await expect(create(db, "spots", { ...spot, lat: 120 })).rejects.toThrow();
  expect(await db.spots.count()).toBe(0);
  expect(await db.pending.count()).toBe(0);
});

test("many edits leave a single mark, and each one changes it", async () => {
  const { id } = await create(db, "spots", spot);
  const first = await db.pending.get(["spots", id]);
  await update(db, "spots", id, { notes: "Funciona con marea subiendo" });
  await update(db, "spots", id, { name: "Otro nombre" });

  expect(await db.pending.count()).toBe(1);
  expect((await db.pending.get(["spots", id]))?.change).not.toBe(first?.change);
  expect(await db.spots.get(id)).toMatchObject({
    name: "Otro nombre",
    notes: "Funciona con marea subiendo",
  });
});

test("deleting keeps the row, marked, for the other side to find out", async () => {
  const { id } = await create(db, "spots", spot);
  const deleted = await remove(db, "spots", id);
  expect(deleted.deleted_at).toBe(deleted.edited_at);
  expect(await db.spots.count()).toBe(1);
});

test("an edit is always newer, even if the phone's clock goes back", async () => {
  vi.useFakeTimers({ toFake: ["Date"], now: new Date("2027-01-05T12:00:00Z") });
  const { id, edited_at } = await create(db, "spots", spot);
  vi.setSystemTime(new Date("2027-01-04T12:00:00Z"));
  const edited = await update(db, "spots", id, { notes: "x" });
  expect(Date.parse(edited.edited_at)).toBeGreaterThan(Date.parse(edited_at));
});
