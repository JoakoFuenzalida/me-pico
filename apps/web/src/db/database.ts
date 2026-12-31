import type { Bounds, Row, TableName } from "@me-pico/domain";
import { Dexie, type EntityTable, type Table } from "dexie";

/** "This row changed": what is left to upload. The row itself is read when sending. */
export interface PendingMark {
  table: TableName;
  id: string;
  /** New on every edit, so the sync can tell if the row changed while it was being sent. */
  change: string;
  /** Why the cloud turned it down. Editing the row clears it. */
  error?: string;
}

/** The picture itself, apart from its row: rows travel on every edit, pictures only once. */
export interface PhotoFile {
  /** The id of its `photos` row. */
  id: string;
  blob: Blob;
  /** Why the cloud turned it down. */
  error?: string;
}

/** Whose data this phone holds. At most one row. */
export interface Account {
  /** Their id in the cloud. */
  id: string;
  email: string;
  /** Per table, the last change of the cloud this phone has seen. */
  seen?: Partial<Record<TableName, number>>;
  /** The last time a sync ended well. */
  synced_at?: string;
}

/** An area of the map kept to see it without signal. Only in this phone. */
export interface MapZone {
  id: string;
  name: string;
  bounds: Bounds;
  bytes: number;
  saved_at: string;
}

/** A piece of the map, as the provider sent it. Two zones can share it. */
export interface MapFile {
  key: string;
  zones: string[];
  data: ArrayBuffer;
}

export type LocalDatabase = Dexie & {
  [T in TableName]: EntityTable<Row<T>, "id">;
} & {
  pending: Table<PendingMark, [TableName, string]>;
  photo_files: Table<PhotoFile, string>;
  account: Table<Account, string>;
  map_zones: Table<MapZone, string>;
  map_files: Table<MapFile, string>;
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
  db.version(2).stores({ photo_files: "id" });
  db.version(3).stores({ account: "id" });
  db.version(4).stores({ map_zones: "id", map_files: "key, *zones" });
  return db;
}
