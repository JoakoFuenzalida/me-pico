import "fake-indexeddb/auto";
import { beforeEach, expect, test } from "vitest";
import { addPerson, admin, phone } from "../../../../supabase/tests/cloud";
import { openDatabase, type LocalDatabase } from "../db/database";
import { listNotInCloud } from "../db/notInCloud";
import { create } from "../db/write";
import { isSessionExpired, signIn, signOut } from "./account";

const spot = {
  name: "Roca inventada",
  kind: "rocks",
  lat: -30.1,
  lng: -75.6,
  source: "pin",
  accuracy_m: null,
  notes: "",
} as const;

let db: LocalDatabase;
beforeEach(() => {
  db = openDatabase(crypto.randomUUID());
});

test("signing in keeps what was logged before", async () => {
  const { id, email, password } = await addPerson();
  const { cloud } = phone();
  await create(db, "spots", spot);

  expect(await signIn(db, cloud, email, "otra")).toBe("wrong");
  expect(await db.account.count()).toBe(0);

  expect(await signIn(db, cloud, email, password)).toBeUndefined();
  expect(await db.account.toArray()).toEqual([{ id, email }]);
  expect(await isSessionExpired(cloud)).toBe(false);
  expect(await listNotInCloud(db)).toHaveLength(1);
});

test("another person cannot enter over someone's data", async () => {
  const [ana, beto] = await Promise.all([addPerson(), addPerson()]);
  const { cloud } = phone();
  await signIn(db, cloud, ana.email, ana.password);
  await create(db, "spots", spot);

  const problem = await signIn(db, cloud, beto.email, beto.password);
  expect(problem).toBe("someone-else");
  expect(await db.account.toArray()).toMatchObject([{ id: ana.id }]);
  expect(await db.spots.count()).toBe(1);
  expect(await isSessionExpired(cloud)).toBe(true);

  await signOut(db, cloud);
  expect(await listNotInCloud(db)).toHaveLength(0);
  expect(await db.spots.count()).toBe(0);
  expect(await signIn(db, cloud, beto.email, beto.password)).toBeUndefined();
});

test("a session the cloud no longer accepts is expired, and the data stays", async () => {
  const { id, email, password } = await addPerson();
  const { cloud, kept } = phone();
  await signIn(db, cloud, email, password);
  await create(db, "spots", spot);

  // An hour later, and the account is gone.
  for (const [name, value] of kept) {
    const session = JSON.parse(value) as object;
    kept.set(name, JSON.stringify({ ...session, expires_at: 1 }));
  }
  await admin.auth.admin.deleteUser(id);

  expect(await isSessionExpired(cloud)).toBe(true);
  expect(await db.account.count()).toBe(1);
  expect(await db.spots.count()).toBe(1);
});
