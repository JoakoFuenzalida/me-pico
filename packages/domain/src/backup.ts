import { z } from "zod";
import { recordSchemas, type Row, type TableName } from "./records";

/**
 * Raise it when an older app could not read the file. When a table gets a new column, files
 * made before do not have it: give it a default here, or they stop being readable.
 */
const FORMAT = 1;

/** Everything a person logged, deleted rows included: they are what tells an old copy from a new one. */
export interface Backup {
  exported_at: string;
  /** Whose it is, if they had an account. Never their email. */
  account_id: string | null;
  tables: { [T in TableName]: Row<T>[] };
}

export type BackupProblem = "not-a-backup" | "newer-app";

const header = z.object({ app: z.literal("me-pico"), format: z.int() });
const content = z.object({
  exported_at: z.iso.datetime(),
  account_id: z.uuid().nullable(),
  tables: z.object(
    Object.fromEntries(
      Object.entries(recordSchemas).map(([table, schema]) => [
        table,
        z.array(schema),
      ]),
    ),
  ),
});

export function writeBackup(backup: Backup): string {
  return JSON.stringify(
    { app: "me-pico", format: FORMAT, ...backup } satisfies Backup &
      z.infer<typeof header>,
    null,
    2,
  );
}

/** All of it or nothing: with one bad row, the file is not trusted. */
export function readBackup(text: string): Backup | BackupProblem {
  let json: unknown;
  try {
    json = JSON.parse(text);
  } catch {
    return "not-a-backup";
  }
  const { data } = header.safeParse(json);
  if (!data) return "not-a-backup";
  if (data.format > FORMAT) return "newer-app";
  const read = content.safeParse(json);
  return read.success ? (read.data as unknown as Backup) : "not-a-backup";
}
