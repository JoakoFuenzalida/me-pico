import { expect, test } from "vitest";
import { readBackup, writeBackup, type Backup } from "./backup";

const backup: Backup = {
  exported_at: "2026-12-31T12:00:00.000Z",
  account_id: null,
  tables: {
    gear_rods: [],
    gear_reels: [],
    gear_lines: [],
    gear_lures: [],
    setups: [],
    spots: [
      {
        id: "7c0e5f0e-52a5-4f0c-9d6c-1d2f3a4b5c6d",
        created_at: "2026-12-30T12:00:00.000Z",
        edited_at: "2026-12-30T12:00:00.000Z",
        deleted_at: null,
        name: "Muelle inventado",
        kind: "pier",
        lat: -30,
        lng: -72,
        source: "pin",
        accuracy_m: null,
        notes: "",
      },
    ],
    trips: [],
    catches: [],
    photos: [],
  },
};
const changed = (change: object) =>
  JSON.stringify({ ...(JSON.parse(writeBackup(backup)) as object), ...change });

test("reads what it wrote", () => {
  expect(readBackup(writeBackup(backup))).toEqual(backup);
});

test("turns down what it cannot trust", () => {
  const [spot] = backup.tables.spots;
  const badRow = { ...backup.tables, spots: [{ ...spot, lat: 120 }] };
  const oneTableLess = { ...backup.tables, photos: undefined };
  for (const text of [
    "not json",
    "null",
    "{}",
    changed({ app: "other" }),
    changed({ tables: badRow }),
    changed({ tables: oneTableLess }),
  ])
    expect(readBackup(text)).toBe("not-a-backup");
});

test("says when the file is from a newer app", () => {
  expect(readBackup(changed({ format: 2, tables: "other" }))).toBe("newer-app");
});
