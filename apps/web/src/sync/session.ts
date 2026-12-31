import { recordSchemas, type TableName } from "@me-pico/domain";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { LocalDatabase } from "../db/database";

/** A row goes up after what it points to. */
export const parentsFirst = Object.keys(recordSchemas) as TableName[];

/** `retry`: the network or the cloud failed. What is left stays for later. */
export type SyncResult = "done" | "retry" | "signed-out";

/** The network or the cloud failed: a reason to stop, not to blame a row. */
export class Unreachable extends Error {}

class SignedOut extends Error {}

export async function attempt(work: () => Promise<void>): Promise<SyncResult> {
  try {
    await work();
    return "done";
  } catch (error) {
    if (error instanceof Unreachable) return "retry";
    if (error instanceof SignedOut) return "signed-out";
    throw error;
  }
}

/** Asked before each request: one person's rows never travel with another's session. */
export async function checkOwner(
  db: LocalDatabase,
  { auth }: SupabaseClient,
): Promise<string> {
  const owner = await db.account.toCollection().first();
  if (!owner) throw new SignedOut();
  const { data, error } = await auth.getSession();
  if (data.session?.user.id === owner.id) return owner.id;
  if (error && isTemporary(error.status ?? 0)) throw new Unreachable();
  throw new SignedOut();
}

/** No answer, a session that has to be renewed, too many requests, or the cloud is down. */
export function isTemporary(status: number): boolean {
  return [0, 401, 408, 429].includes(status) || status >= 500;
}

/** With a weak signal a request can hang for minutes. */
export const timeout = () => AbortSignal.timeout(30_000);
