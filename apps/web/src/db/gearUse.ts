import type { Row } from "@me-pico/domain";
import type { LocalDatabase } from "./database";
import { listGear } from "./gear";
import { listSetups, withGear, type SetupWithGear } from "./setups";

/** The gear of a trip and its catches, by id. Even what was deleted later. */
export interface UsedGear {
  setups: Map<string, SetupWithGear>;
  lures: Map<string, Row<"gear_lures">>;
}

export async function usedGear(
  db: LocalDatabase,
  rows: (Row<"trips"> | Row<"catches">)[],
): Promise<UsedGear> {
  const setupIds = new Set(rows.flatMap((row) => row.setup_id ?? []));
  const lureIds = new Set(
    rows.flatMap((row) => ("lure_id" in row && row.lure_id) || []),
  );
  const setups = await db.setups
    .where("id")
    .anyOf([...setupIds])
    .toArray();
  const lures = await db.gear_lures
    .where("id")
    .anyOf([...lureIds])
    .toArray();
  const complete = await Promise.all(
    setups.map((setup) => withGear(db, setup)),
  );
  return {
    setups: new Map(complete.map((found) => [found.setup.id, found])),
    lures: new Map(lures.map((lure) => [lure.id, lure])),
  };
}

export interface GearChoices {
  /** Without the archived ones. */
  setups: SetupWithGear[];
  lures: Row<"gear_lures">[];
  /** What was used last, to start from there. */
  last: Pick<Row<"catches">, "setup_id" | "lure_id" | "rig_weight_g">;
}

/** What can be chosen, for a new trip or for a catch of the one given. */
export async function gearChoices(
  db: LocalDatabase,
  trip?: Row<"trips">,
): Promise<GearChoices> {
  const setups = (await listSetups(db)).filter(
    ({ setup }) => setup.archived_at === null,
  );
  const lures = await listGear<"gear_lures">(db, { table: "gear_lures" });

  const lastFish = await latestCatch(db);
  const lastInTrip = trip && (await latestCatch(db, trip.id));
  const setup_id = trip
    ? (lastInTrip ?? trip).setup_id
    : ((await latestTrip(db))?.setup_id ?? null);
  const hasLure = lures.some(({ id }) => id === lastFish?.lure_id);

  return {
    setups,
    lures,
    last: {
      setup_id: setups.some(({ setup }) => setup.id === setup_id)
        ? setup_id
        : null,
      lure_id: (hasLure && lastFish?.lure_id) || null,
      rig_weight_g: (hasLure && lastFish?.rig_weight_g) || null,
    },
  };
}

function latestTrip(db: LocalDatabase) {
  return db.trips
    .orderBy("started_at")
    .reverse()
    .filter((trip) => trip.deleted_at === null)
    .first();
}

/** The last one logged, which is what the person has in hand. */
async function latestCatch(db: LocalDatabase, tripId?: string) {
  const all = tripId ? db.catches.where({ trip_id: tripId }) : db.catches;
  const catches = await all
    .filter((fish) => fish.deleted_at === null)
    .toArray();
  return catches.sort((a, b) => b.created_at.localeCompare(a.created_at))[0];
}
