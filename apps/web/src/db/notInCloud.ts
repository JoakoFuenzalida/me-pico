import type { Row, TableName } from "@me-pico/domain";
import type { LocalDatabase } from "./database";
import { photosToUpload } from "./photos";

/** A row that is only in this phone, or a photo whose picture is. */
export type NotInCloud = {
  [T in TableName]: {
    table: T;
    row: Row<T>;
    /** Why the cloud turned it down, if it did. */
    error: string | undefined;
  };
}[TableName];

/** What would be lost by emptying the phone now. A photo counts once, with its picture. */
export async function listNotInCloud(db: LocalDatabase): Promise<NotInCloud[]> {
  const found = new Map<string, NotInCloud>();
  const add = async (table: TableName, id: string, error?: string) => {
    const row = await db.table<unknown, string>(table).get(id);
    if (row) found.set(id, { table, row, error } as NotInCloud);
  };
  for (const { table, id, error } of await db.pending.toArray())
    await add(table, id, error);
  for (const { id, error } of await photosToUpload(db))
    await add("photos", id, found.get(id)?.error ?? error);
  return [...found.values()];
}

/** Trips with something left to upload: theirs, of their catches or of their photos. */
export async function tripsNotInCloud(db: LocalDatabase): Promise<Set<string>> {
  const trips = new Set<string>();
  // Without an account nothing goes up, and saying it of each trip would be noise.
  if ((await db.account.count()) === 0) return trips;
  for (const { table, row } of await listNotInCloud(db)) {
    if (table === "trips") trips.add(row.id);
    if (table === "catches") trips.add(row.trip_id);
    if (table === "photos" && row.catch_id) {
      const fish = await db.catches.get(row.catch_id);
      if (fish) trips.add(fish.trip_id);
    }
  }
  return trips;
}
