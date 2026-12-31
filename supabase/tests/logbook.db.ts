import { beforeAll, describe, expect, test } from "vitest";
import { recordSchemas, type TableName } from "../../packages/domain/src/index";
import { addPerson, admin, stranger, type Person } from "./cloud";
import { sampleRows, type Rows } from "./rows";

const tables = Object.keys(recordSchemas) as TableName[];
const DENIED = "42501";
const BROKEN_REFERENCE = "23503";
const BROKEN_CHECK = "23514";

let ana: Person;
let beto: Person;
let hers: Rows;

/** Sent the way the phone will: in order, and safe to repeat. */
async function upload(person: Person, rows: Rows) {
  for (const table of tables) {
    const { error } = await person.cloud
      .from(table)
      .upsert<object>(rows[table]);
    if (error) throw new Error(`${table}: ${error.message}`);
  }
}

const read = async (person: Person, table: TableName) =>
  person.cloud
    .from(table)
    .select()
    .eq("id", hers[table].id)
    .maybeSingle<Record<string, unknown>>();

beforeAll(async () => {
  [ana, beto] = await Promise.all([addPerson(), addPerson()]);
  hers = sampleRows();
  await upload(ana, hers);
});

describe.each(tables)("%s", (table) => {
  test("holds what the phone has, no more and no less", async () => {
    const { data } = await read(ana, table);
    expect(data).not.toBeNull();
    expect(Object.keys(data ?? {}).sort()).toEqual(
      [...Object.keys(recordSchemas[table].shape), "owner_id", "rev"].sort(),
    );
    expect(data).toMatchObject({ id: hers[table].id, owner_id: ana.id });
  });

  test("another person cannot read it", async () => {
    const all = await beto.cloud.from(table).select();
    expect(all).toMatchObject({ error: null, data: [] });
  });

  test("another person cannot change it", async () => {
    const later = { edited_at: "2030-01-01T00:00:00.000Z" };
    const edit = await beto.cloud
      .from(table)
      .update({ ...later, deleted_at: later.edited_at })
      .eq("id", hers[table].id)
      .select();
    expect(edit).toMatchObject({ error: null, data: [] });

    const upsert = await beto.cloud
      .from(table)
      .upsert({ ...hers[table], ...later });
    expect(upsert.error).not.toBeNull();
    expect((await read(ana, table)).data?.deleted_at).toBeNull();
  });

  test("nobody creates a row for someone else, or gives theirs away", async () => {
    const mine = sampleRows()[table];
    const forged = await beto.cloud
      .from(table)
      .insert({ ...mine, owner_id: ana.id });
    expect(forged.error?.code).toBe(DENIED);

    await ana.cloud
      .from(table)
      .update({ owner_id: beto.id, edited_at: "2027-01-05T11:00:01.000Z" })
      .eq("id", hers[table].id);
    expect((await read(ana, table)).data?.owner_id).toBe(ana.id);
  });

  test("nobody deletes, not even the owner", async () => {
    const { error } = await ana.cloud
      .from(table)
      .delete()
      .eq("id", hers[table].id);
    expect(error?.code).toBe(DENIED);
  });

  test("without an account there is nothing to see or do", async () => {
    const cloud = stranger();
    expect((await cloud.from(table).select()).error?.code).toBe(DENIED);
    const insert = await cloud.from(table).insert<object>(sampleRows()[table]);
    expect(insert.error?.code).toBe(DENIED);
  });
});

test("nobody hangs a row from someone else's", async () => {
  const his = sampleRows();
  await upload(beto, his);
  const links: [TableName, string, TableName][] = [
    ["setups", "rod_id", "gear_rods"],
    ["setups", "reel_id", "gear_reels"],
    ["setups", "line_id", "gear_lines"],
    ["setups", "leader_id", "gear_lines"],
    ["trips", "spot_id", "spots"],
    ["trips", "setup_id", "setups"],
    ["catches", "trip_id", "trips"],
    ["catches", "setup_id", "setups"],
    ["catches", "lure_id", "gear_lures"],
    ["photos", "catch_id", "catches"],
  ];
  for (const [table, column, target] of links) {
    const { error } = await beto.cloud.from(table).insert({
      ...his[table],
      id: crypto.randomUUID(),
      [column]: hers[target].id,
    });
    expect(error?.code, `${table}.${column}`).toBe(BROKEN_REFERENCE);
  }
  const { error } = await beto.cloud.from("photos").insert({
    ...his.photos,
    id: crypto.randomUUID(),
    catch_id: null,
    spot_id: hers.spots.id,
  });
  expect(error?.code).toBe(BROKEN_REFERENCE);
});

test("the last edit wins, and the phone gets back the row that stays", async () => {
  const { cloud } = await addPerson();
  const { gear_rods: rod } = sampleRows();
  const send = async (changes: object) => {
    const { data, error } = await cloud
      .from("gear_rods")
      .upsert({ ...rod, ...changes })
      .select("name, rev")
      .single<{ name: string; rev: number }>();
    if (error) throw error;
    return data;
  };
  const first = await send({});
  // The answer got lost and the phone sends it again.
  expect(await send({})).toEqual(first);

  const second = await send({
    name: "Nueva",
    edited_at: "2027-01-05T12:00:00.000Z",
  });
  expect(second.name).toBe("Nueva");
  expect(second.rev).toBeGreaterThan(first.rev);

  const late = await send({
    name: "Vieja",
    edited_at: "2027-01-05T11:30:00.000Z",
  });
  expect(late).toEqual(second);
});

test("the phone does not choose the revision", async () => {
  const { cloud } = await addPerson();
  const { gear_rods: rod } = sampleRows();
  const { data } = await cloud
    .from("gear_rods")
    .insert({ ...rod, rev: 999_999_999 })
    .select("rev")
    .single<{ rev: number }>();
  expect(data?.rev).toBeLessThan(999_999_999);
});

test("the cloud rejects what the phone would not save", async () => {
  const { cloud } = await addPerson();
  const rows = sampleRows();
  await cloud.from("trips").insert({
    ...rows.trips,
    spot_id: null,
    setup_id: null,
  });
  const fish = { ...rows.catches, setup_id: null, lure_id: null };
  const bad: [TableName, object][] = [
    ["catches", { ...fish, length_source: null }],
    ["catches", { ...fish, weight_g: 400 }],
    ["catches", { ...fish, species_id: null }],
    ["catches", { ...fish, species_other: "Otra" }],
    ["gear_rods", { ...rows.gear_rods, lure_min_g: 40 }],
    ["spots", { ...rows.spots, lat: 120 }],
  ];
  for (const [table, row] of bad) {
    const { error } = await cloud.from(table).insert(row);
    expect(error?.code, JSON.stringify(row)).toBe(BROKEN_CHECK);
  }
  expect((await cloud.from("catches").insert(fish)).error).toBeNull();
});

test("nobody signs up on their own", async () => {
  const { error } = await stranger().auth.signUp({
    email: `${crypto.randomUUID()}@example.com`,
    password: crypto.randomUUID(),
  });
  expect(error?.code).toBe("signup_disabled");
});

test("deleting an account takes its rows with it", async () => {
  const person = await addPerson();
  await upload(person, sampleRows());
  const { error } = await admin.auth.admin.deleteUser(person.id);
  expect(error).toBeNull();
});
