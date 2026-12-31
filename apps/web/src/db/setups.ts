import type { Draft, Row } from "@me-pico/domain";
import type { LocalDatabase } from "./database";
import { create, update } from "./write";

/** What the setup form fills in. */
export type SetupFields = Omit<Draft<"setups">, "archived_at">;

/** A setup with its pieces, even those deleted later: it was still used with them. */
export interface SetupWithGear {
  setup: Row<"setups">;
  rod: Row<"gear_rods"> | undefined;
  reel: Row<"gear_reels"> | undefined;
  line: Row<"gear_lines"> | undefined;
  leader: Row<"gear_lines"> | undefined;
}

export async function listSetups(db: LocalDatabase): Promise<SetupWithGear[]> {
  const setups = await db.setups
    .filter((setup) => setup.deleted_at === null)
    .toArray();
  setups.sort((a, b) => a.name.localeCompare(b.name, "es"));
  return Promise.all(setups.map((setup) => withGear(db, setup)));
}

export async function withGear(
  db: LocalDatabase,
  setup: Row<"setups">,
): Promise<SetupWithGear> {
  const { rod_id, reel_id, line_id, leader_id } = setup;
  return {
    setup,
    rod: rod_id ? await db.gear_rods.get(rod_id) : undefined,
    reel: reel_id ? await db.gear_reels.get(reel_id) : undefined,
    line: line_id ? await db.gear_lines.get(line_id) : undefined,
    leader: leader_id ? await db.gear_lines.get(leader_id) : undefined,
  };
}

export async function findSetup(
  db: LocalDatabase,
  id: string,
): Promise<(SetupWithGear & { used: boolean }) | null> {
  const setup = await db.setups.get(id);
  if (!setup || setup.deleted_at !== null) return null;
  return { ...(await withGear(db, setup)), used: await isUsed(db, id) };
}

async function isUsed(db: LocalDatabase, id: string): Promise<boolean> {
  const uses = (row: Row<"trips"> | Row<"catches">) =>
    row.setup_id === id && row.deleted_at === null;
  return (
    (await db.trips.filter(uses).count()) > 0 ||
    (await db.catches.filter(uses).count()) > 0
  );
}

const pieces = ["rod_id", "reel_id", "line_id", "leader_id"] as const;

/**
 * A setup already used keeps its pieces, or the past would change with it: it is
 * archived, and the new pieces go in a copy.
 */
export function updateSetup(
  db: LocalDatabase,
  id: string,
  fields: SetupFields,
): Promise<Row<"setups">> {
  return db.transaction(
    "rw",
    ["setups", "trips", "catches", "pending"],
    async () => {
      const before = await db.setups.get(id);
      if (!before) throw new Error(`No setup with id ${id}`);
      const samePieces = pieces.every(
        (piece) => before[piece] === fields[piece],
      );
      if (samePieces || !(await isUsed(db, id)))
        return update(db, "setups", id, fields);
      await archiveSetup(db, id);
      return create(db, "setups", { ...fields, archived_at: null });
    },
  );
}

export function archiveSetup(
  db: LocalDatabase,
  id: string,
): Promise<Row<"setups">> {
  return update(db, "setups", id, { archived_at: new Date().toISOString() });
}
