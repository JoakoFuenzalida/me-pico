import {
  recordSchemas,
  type Draft,
  type Row,
  type TableName,
} from "@me-pico/domain";
import type { LocalDatabase, PendingMark } from "./database";

/** Never earlier than the previous edit, even if the phone's clock went back: the last edit wins. */
function nextEdit(previous?: string): string {
  const after = previous ? Date.parse(previous) + 1 : 0;
  return new Date(Math.max(Date.now(), after)).toISOString();
}

/** The only way in for what the person writes: row and pending mark are saved together, or neither is. */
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

/**
 * The cloud answered for a row that was sent. If it was edited meanwhile, or the phone was
 * emptied, there is nothing to settle: what the person wrote last is never overwritten.
 */
export function settle<T extends TableName>(
  db: LocalDatabase,
  sent: PendingMark & { table: T },
  answer: { newer?: Row<T> | undefined } | { error: string },
): Promise<void> {
  const { table, id } = sent;
  return db.transaction("rw", [table, "pending"], async () => {
    const mark = await db.pending.get([table, id]);
    if (mark?.change !== sent.change) return;
    if ("error" in answer) {
      await db.pending.put({ ...mark, error: answer.error });
      return;
    }
    await db.pending.delete([table, id]);
    if (answer.newer) await db.table<Row<T>, string>(table).put(answer.newer);
  });
}

/**
 * Rows that came from the cloud, and how far that goes: together, or a cut would skip some.
 * What is still pending here stays as it is, and is settled when it goes up.
 */
export function receive<T extends TableName>(
  db: LocalDatabase,
  owner: string,
  table: T,
  rows: Row<T>[],
  seen: number,
): Promise<void> {
  const tables = [table, "account", "pending", "photo_files"];
  return db.transaction("rw", tables, async () => {
    // Signed out meanwhile: the phone is empty, and stays that way.
    const account = await db.account.get(owner);
    if (!account) return;
    for (const row of rows) {
      if (await db.pending.get([table, row.id])) continue;
      const local = await db.table<Row<T>, string>(table).get(row.id);
      if (local?.edited_at === row.edited_at) continue;
      await db.table<Row<T>, string>(table).put(row);
      if (table === "photos" && row.deleted_at)
        await db.photo_files.delete(row.id);
    }
    await db.account.put({
      ...account,
      seen: { ...account.seen, [table]: seen },
    });
  });
}
