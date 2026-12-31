import {
  chileanDay,
  readBackup,
  recordSchemas,
  writeBackup,
  type Backup,
  type BackupProblem,
  type Row,
  type TableName,
} from "@me-pico/domain";
// Without its own compressor, which weighs more than the rest: photos already are, and every
// browser this app runs on brings one.
import {
  BlobReader,
  BlobWriter,
  configure,
  TextReader,
  TextWriter,
  ZipReader,
  ZipWriter,
} from "@zip.js/zip.js/lib/zip-core-external.js";
import type { LocalDatabase } from "../db/database";
import { tripsSheet } from "./tripsSheet";

configure({ useWebWorkers: false });

const DATA = "me-pico.json";
const SHEET = "salidas.csv";
const PICTURES = "fotos/";
const TYPES: Record<string, string> = {
  webp: "image/webp",
  jpg: "image/jpeg",
  png: "image/png",
};

export interface BackupFile {
  name: string;
  blob: Blob;
  /** Photos left out, because their picture is not in this phone. */
  missing: number;
}

/** A zip with everything: the data to import it back, a spreadsheet of the trips, and the photos. */
export async function exportAll(db: LocalDatabase): Promise<BackupFile> {
  const now = new Date();
  const { backup, pictures } = await readAll(db, now);
  const zip = new ZipWriter(new BlobWriter("application/zip"), { level: 0 });

  const paths = new Map<string, string>();
  for (const { id, blob } of pictures) {
    const type = Object.keys(TYPES).find((type) => TYPES[type] === blob.type);
    paths.set(id, `${PICTURES}${id}.${type ?? "webp"}`);
  }
  const sheet = await tripsSheet(
    db,
    (photo) => paths.get(photo.id) ?? photo.original_name,
  );
  await zip.add(DATA, new TextReader(writeBackup(backup)));
  await zip.add(SHEET, new TextReader(sheet));
  for (const { id, blob } of pictures)
    await zip.add(paths.get(id) ?? id, new BlobReader(blob));

  const alive = backup.tables.photos.filter((photo) => !photo.deleted_at);
  return {
    name: `me-pico-${chileanDay(now)}.zip`,
    blob: await zip.close(),
    missing: alive.filter(({ id }) => !paths.has(id)).length,
  };
}

/** All at once, so that no row points to one that is not in the file. */
function readAll(db: LocalDatabase, now: Date) {
  const names = Object.keys(recordSchemas) as TableName[];
  return db.transaction("r", [...names, "account", "photo_files"], async () => {
    const rows = await Promise.all(
      names.map(async (table) => [
        table,
        await db.table<Row<TableName>>(table).toArray(),
      ]),
    );
    const backup: Backup = {
      exported_at: now.toISOString(),
      account_id: (await db.account.toCollection().first())?.id ?? null,
      tables: Object.fromEntries(rows) as Backup["tables"],
    };
    return { backup, pictures: await db.photo_files.toArray() };
  });
}

export interface OpenedBackup {
  backup: Backup;
  pictures: Map<string, Blob>;
}

/** Reads all of it before anything is changed. */
export async function openBackup(
  file: Blob,
): Promise<OpenedBackup | BackupProblem> {
  const zip = new ZipReader(new BlobReader(file), { checkCrc32: true });
  try {
    const entries = await zip.getEntries();
    let backup: Backup | BackupProblem = "not-a-backup";
    const pictures = new Map<string, Blob>();
    for (const entry of entries) {
      if (entry.directory) continue;
      if (entry.filename === DATA)
        backup = readBackup(await entry.getData(new TextWriter()));
      const [, id, type] = /^fotos\/(.+)\.(\w+)$/.exec(entry.filename) ?? [];
      const mime = TYPES[type ?? ""];
      if (id && mime)
        pictures.set(id, await entry.getData(new BlobWriter(mime)));
    }
    return typeof backup === "string" ? backup : { backup, pictures };
  } catch (error) {
    // Not a zip, or cut halfway.
    console.error(error);
    return "not-a-backup";
  } finally {
    await zip.close();
  }
}
