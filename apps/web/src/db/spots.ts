import type { Row } from "@me-pico/domain";
import type { LocalDatabase } from "./database";

export async function listSpots(db: LocalDatabase): Promise<Row<"spots">[]> {
  const spots = await db.spots
    .filter((spot) => spot.deleted_at === null)
    .toArray();
  return spots.sort((a, b) => a.name.localeCompare(b.name, "es"));
}

export async function findSpot(
  db: LocalDatabase,
  id: string,
): Promise<Row<"spots"> | null> {
  const spot = await db.spots.get(id);
  return spot && spot.deleted_at === null ? spot : null;
}
