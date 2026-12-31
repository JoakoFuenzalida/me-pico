import type { Row, TableName } from "@me-pico/domain";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { LocalDatabase, PendingMark } from "../db/database";
import { settle } from "../db/write";
import { fromCloud } from "./fromCloud";
import {
  attempt,
  checkOwner,
  isTemporary,
  parentsFirst,
  timeout,
  Unreachable,
  type SyncResult,
} from "./session";

const BATCH = 50;

interface Outgoing {
  mark: PendingMark;
  row: Row<TableName>;
}

/** Sends what is pending. It can be cut at any point and repeated: nothing is lost or doubled. */
export function upload(
  db: LocalDatabase,
  cloud: SupabaseClient,
): Promise<SyncResult> {
  return attempt(async () => {
    const attempted = new Set<string>();
    // Again while there are changes made during the previous round.
    for (;;) {
      const outgoing = (await readPending(db)).filter(
        ({ mark }) => !attempted.has(mark.change),
      );
      if (outgoing.length === 0) return;

      for (const table of parentsFirst) {
        const rows = outgoing.filter(({ mark }) => mark.table === table);
        for (let start = 0; start < rows.length; start += BATCH) {
          await checkOwner(db, cloud);
          await send(db, cloud, table, rows.slice(start, start + BATCH));
        }
      }
      for (const { mark } of outgoing) attempted.add(mark.change);
    }
  });
}

/** All at once, so that no row points to another one saved later. */
function readPending(db: LocalDatabase): Promise<Outgoing[]> {
  return db.transaction("r", [...parentsFirst, "pending"], async () => {
    const outgoing: Outgoing[] = [];
    for (const mark of await db.pending.toArray()) {
      const row = await db.table<Row<TableName>>(mark.table).get(mark.id);
      if (row) outgoing.push({ mark, row });
    }
    return outgoing;
  });
}

async function send(
  db: LocalDatabase,
  cloud: SupabaseClient,
  table: TableName,
  outgoing: Outgoing[],
): Promise<void> {
  const { data, error, status } = await cloud
    .from(table)
    .upsert<object>(outgoing.map(({ row }) => row))
    .select()
    .abortSignal(timeout());

  if (error) {
    if (isTemporary(status)) throw new Unreachable(error.message);
    const [only, ...others] = outgoing;
    if (only && others.length === 0) {
      await settle(db, only.mark, { error: error.code });
      return;
    }
    // One bad row turns down the whole batch: one by one, the good ones get in.
    for (const one of outgoing) await send(db, cloud, table, [one]);
    return;
  }

  const answers = new Map(
    (data as Record<string, unknown>[]).map((row) => {
      const answer = fromCloud(table, row);
      return [answer.id, answer];
    }),
  );
  for (const { mark, row } of outgoing) {
    const answer = answers.get(row.id);
    if (!answer) throw new Unreachable(`No answer for ${table} ${row.id}`);
    // The cloud can hold a later edit, from another phone. That one stays.
    const isNewer = answer.edited_at > row.edited_at;
    await settle(db, mark, { newer: isNewer ? answer : undefined });
  }
}
