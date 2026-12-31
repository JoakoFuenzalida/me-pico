import { recordSchemas, type Row, type TableName } from "@me-pico/domain";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { LocalDatabase, PendingMark } from "../db/database";
import { settle } from "../db/write";
import { fromCloud } from "./fromCloud";

/** Parents first: a row never arrives before what it points to. */
const uploadOrder = Object.keys(recordSchemas) as TableName[];
const BATCH = 50;
const TIMEOUT_MS = 30_000;

/** `retry`: the network or the cloud failed, and what is left stays pending. */
export type UploadResult = "done" | "retry" | "signed-out";

interface Outgoing {
  mark: PendingMark;
  row: Row<TableName>;
}

/** The network or the cloud failed: a reason to stop, not to blame a row. */
class Unreachable extends Error {}

/** Sends what is pending. It can be cut at any point and repeated: nothing is lost or doubled. */
export async function upload(
  db: LocalDatabase,
  cloud: SupabaseClient,
): Promise<UploadResult> {
  const attempted = new Set<string>();
  try {
    // Again while there are changes made during the previous round.
    for (;;) {
      const outgoing = (await readPending(db)).filter(
        ({ mark }) => !attempted.has(mark.change),
      );
      if (outgoing.length === 0) return "done";

      for (const table of uploadOrder) {
        const rows = outgoing.filter(({ mark }) => mark.table === table);
        for (let start = 0; start < rows.length; start += BATCH) {
          if (!(await isOwnerSignedIn(db, cloud))) return "signed-out";
          await send(db, cloud, table, rows.slice(start, start + BATCH));
        }
      }
      for (const { mark } of outgoing) attempted.add(mark.change);
    }
  } catch (error) {
    if (error instanceof Unreachable) return "retry";
    throw error;
  }
}

/** All at once, so that no row points to another one saved later. */
function readPending(db: LocalDatabase): Promise<Outgoing[]> {
  return db.transaction("r", [...uploadOrder, "pending"], async () => {
    const outgoing: Outgoing[] = [];
    for (const mark of await db.pending.toArray()) {
      const row = await db.table<Row<TableName>>(mark.table).get(mark.id);
      if (row) outgoing.push({ mark, row });
    }
    return outgoing;
  });
}

/** Asked before each request: one person's rows never go up with another's session. */
async function isOwnerSignedIn(
  db: LocalDatabase,
  cloud: SupabaseClient,
): Promise<boolean> {
  const owner = await db.account.toCollection().first();
  if (!owner) return false;
  const { data, error } = await cloud.auth.getSession();
  if (data.session) return data.session.user.id === owner.id;
  if (error && isTemporary(error.status ?? 0)) throw new Unreachable();
  return false;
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
    .abortSignal(AbortSignal.timeout(TIMEOUT_MS));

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

/** No answer, a session that has to be renewed, too many requests, or the cloud is down. */
function isTemporary(status: number): boolean {
  return [0, 401, 408, 429].includes(status) || status >= 500;
}
