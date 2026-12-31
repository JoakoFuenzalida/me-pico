import { recordSchemas, type Draft, type TableName } from "@me-pico/domain";
import { beforeEach, expect, test } from "vitest";
import { addPerson, type Person } from "../../../../supabase/tests/cloud";
import { sampleRows } from "../../../../supabase/tests/rows";
import { signOut } from "../account/account";
import { create, remove, update } from "../db/write";
import { download } from "./download";
import { neverLeaves, openPhone, passes, type TestPhone } from "./testPhone";
import { upload } from "./upload";

const tables = Object.keys(recordSchemas) as TableName[];
const spot: Draft<"spots"> = {
  name: "Roca inventada",
  kind: "rocks",
  lat: -30.1,
  lng: -75.6,
  source: "pin",
  accuracy_m: null,
  notes: "",
};

let ana: Person;
let old: TestPhone;
let fresh: TestPhone;

beforeEach(async () => {
  ana = await addPerson();
  [old, fresh] = await Promise.all([openPhone(ana), openPhone(ana)]);
});

const up = ({ db, cloud }: TestPhone) => upload(db, cloud);
const down = ({ db, cloud }: TestPhone) => download(db, cloud);
async function sync(phone: TestPhone) {
  expect(await up(phone)).toBe("done");
  expect(await down(phone)).toBe("done");
}

test("a new phone recovers everything, and only what is the person's", async () => {
  const rows = sampleRows();
  for (const table of tables)
    await ana.cloud.from(table).insert<object>(rows[table]);
  const beto = await addPerson();
  await beto.cloud.from("spots").insert(sampleRows().spots);

  await sync(fresh);
  for (const table of tables)
    expect(await fresh.db.table(table).toArray(), table).toEqual([rows[table]]);
  // Nothing to send back.
  expect(await fresh.db.pending.count()).toBe(0);
});

test("edits and deletions arrive too", async () => {
  const { id } = await create(old.db, "spots", spot);
  await sync(old);
  await sync(fresh);

  await update(old.db, "spots", id, { name: "Editada" });
  await sync(old);
  await sync(fresh);
  expect(await fresh.db.spots.get(id)).toMatchObject({ name: "Editada" });

  const { deleted_at } = await remove(fresh.db, "spots", id);
  await sync(fresh);
  await sync(old);
  expect(await old.db.spots.get(id)).toMatchObject({ deleted_at });
});

test.each(["the one that edited last", "the other one"])(
  "the last edit wins in both phones, if %s uploads first",
  async (first) => {
    const { id } = await create(old.db, "spots", spot);
    await sync(old);
    await sync(fresh);

    await update(old.db, "spots", id, { name: "Primera" });
    await new Promise((done) => setTimeout(done, 5));
    await update(fresh.db, "spots", id, { name: "Última" });
    const order = [fresh, old];
    if (first === "the other one") order.reverse();
    for (const phone of [...order, ...order]) await sync(phone);

    for (const { db } of order) {
      expect(await db.spots.get(id)).toMatchObject({ name: "Última" });
      expect(await db.pending.count()).toBe(0);
    }
  },
);

test("what is pending is not overwritten by what comes down", async () => {
  const { id } = await create(old.db, "spots", spot);
  await sync(old);
  await sync(fresh);
  await update(fresh.db, "spots", id, { name: "Sin subir" });
  await update(old.db, "spots", id, { name: "Más nueva" });
  await sync(old);

  await down(fresh);
  expect(await fresh.db.spots.get(id)).toMatchObject({ name: "Sin subir" });
  expect(await fresh.db.pending.count()).toBe(1);
});

test("cut in the middle, it goes on later", async () => {
  const rows = sampleRows();
  for (const table of tables)
    await ana.cloud.from(table).insert<object>(rows[table]);
  fresh.network = [passes, passes, passes, neverLeaves];
  expect(await down(fresh)).toBe("retry");
  expect(await fresh.db.catches.count()).toBe(1);
  expect(await fresh.db.spots.count()).toBe(0);

  await sync(fresh);
  for (const table of tables)
    expect(await fresh.db.table(table).toArray(), table).toEqual([rows[table]]);
});

test("more than fits in one answer comes in several", async () => {
  const many = Array.from({ length: 1_100 }, () => sampleRows().spots);
  await ana.cloud.from("spots").insert(many);
  await sync(fresh);
  expect(await fresh.db.spots.count()).toBe(1_100);
  expect(fresh.requests).toBe(tables.length + 2);
});

test("a change that was finished late is not skipped", async () => {
  await ana.cloud.from("spots").insert(sampleRows().spots);
  const { data } = await ana.cloud
    .from("spots")
    .select("rev")
    .single<{ rev: number }>();
  // This phone already saw later ones.
  await fresh.db.account.update(ana.id, {
    seen: { spots: (data?.rev ?? 0) + 50 },
  });
  await sync(fresh);
  expect(await fresh.db.spots.count()).toBe(1);
});

test("a row of a newer version waits for the update, without holding the others", async () => {
  const [strange, normal] = [sampleRows().spots, sampleRows().spots];
  await ana.cloud.from("spots").insert(strange);
  await ana.cloud.from("spots").insert(normal);
  const untilSpots = [...tables].reverse().indexOf("spots");
  fresh.network = [
    ...Array.from({ length: untilSpots }, () => passes),
    async (send) => {
      const rows = (await (await send()).json()) as { id: string }[];
      return Response.json(
        rows.map((row) =>
          row.id === strange.id ? { ...row, kind: "kayak" } : row,
        ),
      );
    },
  ];
  await sync(fresh);
  expect(await fresh.db.spots.toArray()).toEqual([normal]);

  // Far enough for the overlap not to be what brings it.
  await ana.cloud
    .from("gear_rods")
    .insert(Array.from({ length: 150 }, () => sampleRows().gear_rods));
  await ana.cloud.from("spots").insert(sampleRows().spots);
  await sync(fresh);
  expect(await fresh.db.spots.get(strange.id)).toEqual(strange);
});

test("a photo deleted in another phone frees its space in this one", async () => {
  const { id } = await create(old.db, "photos", {
    catch_id: null,
    spot_id: (await create(old.db, "spots", spot)).id,
    original_name: "foto.jpg",
    uploaded_at: null,
  });
  await sync(old);
  await sync(fresh);
  await fresh.db.photo_files.put({ id, blob: new Blob(["x"]) });
  await remove(old.db, "photos", id);
  await sync(old);
  await sync(fresh);
  expect(await fresh.db.photo_files.count()).toBe(0);
});

test("signing out in the middle leaves the phone empty", async () => {
  await ana.cloud.from("spots").insert(sampleRows().spots);
  const { db, cloud } = fresh;
  const untilSpots = [...tables].reverse().indexOf("spots");
  fresh.network = [
    ...Array.from({ length: untilSpots }, () => passes),
    async (send) => {
      const answer = await send();
      await signOut(db, cloud);
      return answer;
    },
  ];
  expect(await down(fresh)).toBe("signed-out");
  expect(await db.spots.count()).toBe(0);
  expect(await db.account.count()).toBe(0);
});
