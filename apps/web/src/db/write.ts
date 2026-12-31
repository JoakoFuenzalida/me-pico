import {
  recordSchemas,
  type Backup,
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

/**
 * Puts back what a backup has, all or nothing, and answers how many rows changed. What was
 * edited here later stays, except what was deleted: getting it back is what a backup is for.
 */
export function restore(
  db: LocalDatabase,
  backup: Backup,
  pictures: ReadonlyMap<string, Blob>,
): Promise<number> {
  const names = Object.keys(recordSchemas) as TableName[];
  const tables = [...names, "pending", "photo_files"];
  return db.transaction("rw", tables, async () => {
    let restored = 0;
    for (const table of names)
      for (const row of backup.tables[table])
        if (await restoreRow(db, table, row, pictures)) restored++;

    for (const [id, blob] of pictures) {
      const photo = await db.photos.get(id);
      if (!photo || photo.deleted_at || (await db.photo_files.get(id)))
        continue;
      await db.photo_files.put({ id, blob });
    }
    return restored;
  });
}

async function restoreRow(
  db: LocalDatabase,
  table: TableName,
  row: Row<TableName>,
  pictures: ReadonlyMap<string, Blob>,
): Promise<boolean> {
  const local = await db.table<Row<TableName>, string>(table).get(row.id);
  const wasDeleted = Boolean(local?.deleted_at && !row.deleted_at);
  if (local && !wasDeleted && local.edited_at >= row.edited_at) return false;
  // A later edit than the deletion, or the cloud would keep it deleted.
  const edited_at = wasDeleted ? nextEdit(local?.edited_at) : row.edited_at;
  if (!("uploaded_at" in row)) {
    await put(db, table, { ...row, edited_at });
    return true;
  }

  // Each catch has one photo: the one it was changed for stays.
  if (wasDeleted && row.catch_id) {
    const others = db.photos.where({ catch_id: row.catch_id });
    if (await others.filter((photo) => !photo.deleted_at).count()) return false;
  }
  if (row.deleted_at) await db.photo_files.delete(row.id);
  // With the picture at hand it goes up again: the cloud may no longer have it.
  const { uploaded_at } = local && "uploaded_at" in local ? local : row;
  await put(db, table, {
    ...row,
    edited_at,
    uploaded_at: pictures.has(row.id) ? null : uploaded_at,
  });
  return true;
}
