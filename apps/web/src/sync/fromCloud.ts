import { recordSchemas, type Row, type TableName } from "@me-pico/domain";

/** A row as the phone keeps it: without `owner_id` and `rev`, and with times as it writes them. */
export function fromCloud<T extends TableName>(
  table: T,
  row: Record<string, unknown>,
): Row<T> {
  const entries = Object.entries(row).map(([name, value]) => [
    name,
    // Postgres writes the same instant in another way: +00:00 for Z.
    name.endsWith("_at") && typeof value === "string"
      ? new Date(value).toISOString()
      : value,
  ]);
  return recordSchemas[table].parse(Object.fromEntries(entries)) as Row<T>;
}
