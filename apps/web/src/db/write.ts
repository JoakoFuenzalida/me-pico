import {
  recordSchemas,
  type Draft,
  type Row,
  type TableName,
} from "@me-pico/domain";
import type { LocalDatabase } from "./database";

/** Never earlier than the previous edit, even if the phone's clock went back: the last edit wins. */
function nextEdit(previous?: string): string {
  const after = previous ? Date.parse(previous) + 1 : 0;
  return new Date(Math.max(Date.now(), after)).toISOString();
}

/** The only way into the tables: row and pending mark are saved together, or neither is. */
async function put<T extends TableName>(
  db: LocalDatabase,
  table: T,
  row: unknown,
) {
  const valid = recordSchemas[table].parse(row) as Row<T>;
  await db.table<Row<T>, string>(table).put(valid);
  await db.pending.put({ table, id: valid.id, change: crypto.randomUUID() });
  return valid;
}

export function create<T extends TableName>(
  db: LocalDatabase,
  table: T,
  draft: Draft<T>,
): Promise<Row<T>> {
  const now = nextEdit();
  const managed = {
    id: crypto.randomUUID(),
    created_at: now,
    edited_at: now,
    deleted_at: null,
  };
  return db.transaction("rw", [table, "pending"], () =>
    put(db, table, { ...draft, ...managed }),
  );
}

export function update<T extends TableName>(
  db: LocalDatabase,
  table: T,
  id: string,
  changes: Partial<Draft<T>>,
): Promise<Row<T>> {
  return edit(db, table, id, () => changes);
}

/** Marks the row as deleted, so the cloud and other phones find out. */
export function remove<T extends TableName>(
  db: LocalDatabase,
  table: T,
  id: string,
): Promise<Row<T>> {
  return edit(db, table, id, (edited_at) => ({ deleted_at: edited_at }));
}

function edit<T extends TableName>(
  db: LocalDatabase,
  table: T,
  id: string,
  changesAt: (edited_at: string) => object,
): Promise<Row<T>> {
  return db.transaction("rw", [table, "pending"], async () => {
    const row = await db.table<Row<T>, string>(table).get(id);
    if (!row) throw new Error(`No ${table} row with id ${id}`);
    const edited_at = nextEdit(row.edited_at);
    return put(db, table, { ...row, ...changesAt(edited_at), edited_at });
  });
}
