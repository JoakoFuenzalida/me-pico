import type { Row, TableName } from "@me-pico/domain";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { LocalDatabase } from "../db/database";
import { receive } from "../db/write";
import { fromCloud } from "./fromCloud";
import {
  attempt,
  checkOwner,
  parentsFirst,
  timeout,
  Unreachable,
  type SyncResult,
} from "./session";

const PAGE = 500;
/** Two uploads at once can finish in the other order. Going back a little catches the late one. */
const OVERLAP = 100;

/** Brings what changed in the cloud since the last time. It can be cut and repeated. */
export function download(
  db: LocalDatabase,
  cloud: SupabaseClient,
): Promise<SyncResult> {
  return attempt(async () => {
    // Children first: whatever they point to was saved before, so it comes in the same run.
    for (const table of [...parentsFirst].reverse())
      await downloadTable(db, cloud, table);
  });
}

async function downloadTable(
  db: LocalDatabase,
  cloud: SupabaseClient,
  table: TableName,
): Promise<void> {
  let owner = await checkOwner(db, cloud);
  let seen = (await db.account.get(owner))?.seen?.[table] ?? 0;
  let from = seen - OVERLAP;
  let isAllReadable = true;

  for (;;) {
    const { data, error } = await cloud
      .from(table)
      .select()
      .gt("rev", from)
      .order("rev")
      .limit(PAGE)
      // startSync has its own, and knows when the signal returns.
      .retry(false)
      .abortSignal(timeout());
    // Whatever it was, no row of the person is to blame, and nothing was lost.
    if (error) throw new Unreachable(error.message);

    const rows: Row<TableName>[] = [];
    for (const answer of data as (Record<string, unknown> & {
      rev: number;
    })[]) {
      from = answer.rev;
      try {
        rows.push(fromCloud(table, answer));
      } catch (problem) {
        // Written by a newer version of the app. It is asked for again until this one updates.
        console.warn(problem);
        isAllReadable = false;
      }
      if (isAllReadable) seen = Math.max(seen, from);
    }
    await receive(db, owner, table, rows, seen);
    if (data.length < PAGE) return;
    owner = await checkOwner(db, cloud);
  }
}
