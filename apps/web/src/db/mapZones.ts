import type { LocalDatabase, MapZone } from "./database";

export async function listMapZones(db: LocalDatabase): Promise<MapZone[]> {
  const zones = await db.map_zones.toArray();
  return zones.sort((a, b) => a.name.localeCompare(b.name, "es-CL"));
}

export async function findMapFile(
  db: LocalDatabase,
  key: string,
): Promise<ArrayBuffer | undefined> {
  return (await db.map_files.get(key))?.data;
}

/** The whole zone, or nothing: a map with holes would be found out about too late. */
export function keepMapZone(
  db: LocalDatabase,
  zone: Omit<MapZone, "id" | "bytes" | "saved_at">,
  files: ReadonlyMap<string, ArrayBuffer>,
): Promise<void> {
  return db.transaction("rw", db.map_zones, db.map_files, async () => {
    const id = crypto.randomUUID();
    let bytes = 0;
    for (const [key, data] of files) {
      const zones = (await db.map_files.get(key))?.zones ?? [];
      await db.map_files.put({ key, zones: [...zones, id], data });
      bytes += data.byteLength;
    }
    const saved_at = new Date().toISOString();
    await db.map_zones.put({ ...zone, id, bytes, saved_at });
  });
}

/** What another zone also uses stays. */
export function deleteMapZone(db: LocalDatabase, id: string): Promise<void> {
  return db.transaction("rw", db.map_zones, db.map_files, async () => {
    await db.map_zones.delete(id);
    await db.map_files
      .where("zones")
      .equals(id)
      .modify((file, change: { value?: unknown }) => {
        file.zones = file.zones.filter((zone) => zone !== id);
        if (file.zones.length === 0) delete change.value;
      });
  });
}
