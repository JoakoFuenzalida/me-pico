import type { Draft, Row } from "@me-pico/domain";
import type { LocalDatabase } from "./database";

export type GearTable =
  "gear_rods" | "gear_reels" | "gear_lines" | "gear_lures";
export type LineRole = Draft<"gear_lines">["role"];

/** A table of gear. Lines and leaders share one: `role` tells them apart. */
export interface GearSource<T extends GearTable = GearTable> {
  table: T;
  role?: LineRole;
}

export async function listGear<T extends GearTable>(
  db: LocalDatabase,
  source: GearSource<T>,
): Promise<Row<T>[]> {
  const items = await db
    .table<Row<T>, string>(source.table)
    .filter((item) => belongs(item, source))
    .toArray();
  return items.sort((a, b) => a.name.localeCompare(b.name, "es"));
}

export async function findGear<T extends GearTable>(
  db: LocalDatabase,
  source: GearSource<T>,
  id: string,
): Promise<Row<T> | null> {
  const item = await db.table<Row<T>, string>(source.table).get(id);
  return item && belongs(item, source) ? item : null;
}

function belongs(item: Row<GearTable>, { role }: GearSource): boolean {
  const hasRole = !role || ("role" in item && item.role === role);
  return item.deleted_at === null && hasRole;
}
