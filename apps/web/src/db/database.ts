import type { Row, TableName } from "@me-pico/domain";
import { Dexie, type EntityTable, type Table } from "dexie";

/** "This row changed": what is left to upload. The row itself is read when sending. */
export interface PendingMark {
  table: TableName;
  id: string;
  /** New on every edit, so the sync can tell if the row changed while it was being sent. */
  change: string;
}

export type LocalDatabase = Dexie & {
  [T in TableName]: EntityTable<Row<T>, "id">;
} & {
  pending: Table<PendingMark, [TableName, string]>;
};

export function openDatabase(name = "me-pico"): LocalDatabase {
  const db = new Dexie(name) as LocalDatabase;
  // Phones in the field hold data not yet uploaded: never edit a released version, add the next.
  db.version(1).stores({
    gear_rods: "id",
    gear_reels: "id",
    gear_lines: "id",
    gear_lures: "id",
    setups: "id",
    spots: "id",
    trips: "id, started_at, spot_id",
    catches: "id, trip_id, species_id",
    photos: "id, catch_id, spot_id",
    pending: "[table+id]",
  });
  return db;
}
