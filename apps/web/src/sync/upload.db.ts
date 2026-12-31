import "fake-indexeddb/auto";
import { recordSchemas, type Draft, type TableName } from "@me-pico/domain";
import type { SupabaseClient } from "@supabase/supabase-js";
import { beforeEach, expect, test } from "vitest";
import {
  addPerson,
  phone,
  type Person,
} from "../../../../supabase/tests/cloud";
import { sampleRows } from "../../../../supabase/tests/rows";
import { signIn, signOut } from "../account/account";
import { openDatabase, type LocalDatabase } from "../db/database";
import { create, remove, update } from "../db/write";
import { fromCloud } from "./fromCloud";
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

let db: LocalDatabase;
let ana: Person;
let cloud: SupabaseClient;
/** What happens to the next requests for rows. Each one is used once. */
let network: ((send: () => Promise<Response>) => Promise<Response>)[];
let requests: number;

beforeEach(async () => {
  network = [];
  requests = 0;
  ({ cloud } = phone((input, init) => {
    const send = () => fetch(input, init);
    const url = input instanceof Request ? input.url : input.toString();
    if (!url.includes("/rest/")) return send();
    requests += 1;
    return (network.shift() ?? ((send) => send()))(send);
  }));
  db = openDatabase(crypto.randomUUID());
  ana = await addPerson();
  await signIn(db, cloud, ana.email, ana.password);
});

const inCloud = async (table: TableName) =>
  ((await ana.cloud.from(table).select()).data ?? []).map((row) =>
    fromCloud(table, row as Record<string, unknown>),
  );

/** As saved without signal: every table, and the children marked before their parents. */
async function saveOneOfEach() {
  const rows = sampleRows();
  for (const table of [...tables].reverse()) {
    await db.table(table).put(rows[table]);
    const mark = { table, id: rows[table].id, change: crypto.randomUUID() };
    await db.pending.put(mark);
  }
  return rows;
}

test("uploads every table, just as the phone has it", async () => {
  const rows = await saveOneOfEach();
  expect(await upload(db, cloud)).toBe("done");
  expect(await db.pending.count()).toBe(0);
  for (const table of tables)
    expect(await inCloud(table), table).toEqual([rows[table]]);

  requests = 0;
  expect(await upload(db, cloud)).toBe("done");
  expect(requests).toBe(0);
});

test.each(tables.map((_, cut) => cut))(
  "cut at request %i, nothing is lost or doubled",
  async (cut) => {
    const rows = await saveOneOfEach();
    const passes = Array.from(
      { length: cut },
      () => (send: () => Promise<Response>) => send(),
    );
    // It got there, but the answer did not come back.
    const answerLost = async (send: () => Promise<Response>) => {
      await send();
      throw new TypeError("Failed to fetch");
    };
    const neverLeft = () => Promise.reject(new TypeError("Failed to fetch"));
    network = [...passes, answerLost];
    expect(await upload(db, cloud)).toBe("retry");
    network = [neverLeft];
    expect(await upload(db, cloud)).toBe("retry");
    expect(await db.pending.count()).toBe(tables.length - cut);

    expect(await upload(db, cloud)).toBe("done");
    expect(await db.pending.count()).toBe(0);
    for (const table of tables)
      expect(await inCloud(table), table).toEqual([rows[table]]);
  },
);

test("the cloud being down is not the row's fault", async () => {
  await create(db, "spots", spot);
  network = [() => Promise.resolve(new Response("{}", { status: 503 }))];
  expect(await upload(db, cloud)).toBe("retry");
  expect((await db.pending.toArray())[0]).not.toHaveProperty("error");
});

test("what is edited while it is being sent also goes up", async () => {
  const { id } = await create(db, "spots", spot);
  network = [
    async (send) => {
      const answer = await send();
      await update(db, "spots", id, { name: "Editada" });
      return answer;
    },
  ];
  expect(await upload(db, cloud)).toBe("done");
  expect(requests).toBe(2);
  expect(await db.spots.get(id)).toMatchObject({ name: "Editada" });
  expect(await inCloud("spots")).toMatchObject([{ id, name: "Editada" }]);
  expect(await db.pending.count()).toBe(0);
});

test("a deleted row goes up as deleted", async () => {
  const { id } = await create(db, "spots", spot);
  await upload(db, cloud);
  const { deleted_at } = await remove(db, "spots", id);
  await upload(db, cloud);
  expect(await inCloud("spots")).toMatchObject([{ id, deleted_at }]);
});

test("a row the cloud turns down says so, and does not hold the others", async () => {
  const good = await create(db, "spots", spot);
  const bad = await create(db, "spots", spot);
  await db.spots.update(bad.id, { lat: 120 });

  expect(await upload(db, cloud)).toBe("done");
  expect(await inCloud("spots")).toMatchObject([{ id: good.id }]);
  expect(await db.pending.toArray()).toMatchObject([
    { id: bad.id, error: "23514" },
  ]);

  await update(db, "spots", bad.id, { lat: -30 });
  expect(await upload(db, cloud)).toBe("done");
  expect(await db.pending.count()).toBe(0);
});

test("if the cloud has a later edit, the phone takes it", async () => {
  const { id } = await create(db, "spots", spot);
  await upload(db, cloud);
  const later = {
    name: "Desde otro celular",
    edited_at: "2099-01-01T00:00:00.000Z",
  };
  await ana.cloud.from("spots").update(later).eq("id", id);

  await update(db, "spots", id, { name: "Desde este" });
  expect(await upload(db, cloud)).toBe("done");
  expect(await db.spots.get(id)).toMatchObject(later);
  expect(await db.pending.count()).toBe(0);
});

test("without the owner's session nothing leaves the phone", async () => {
  await create(db, "spots", spot);
  await cloud.auth.signOut({ scope: "local" });
  expect(await upload(db, cloud)).toBe("signed-out");

  const beto = await addPerson();
  const { email, password } = beto;
  await cloud.auth.signInWithPassword({ email, password });
  expect(await upload(db, cloud)).toBe("signed-out");

  expect(requests).toBe(0);
  expect(await db.pending.count()).toBe(1);
});

test("signing out in the middle leaves the phone empty and stops", async () => {
  await saveOneOfEach();
  network = [
    async (send) => {
      const answer = await send();
      await signOut(db, cloud);
      return answer;
    },
  ];
  expect(await upload(db, cloud)).toBe("signed-out");
  expect(requests).toBe(1);
  for (const table of tables)
    expect(await db.table(table).count(), table).toBe(0);
});
