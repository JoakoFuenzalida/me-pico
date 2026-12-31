import {
  isAuthApiError,
  isAuthRetryableFetchError,
  type SupabaseClient,
} from "@supabase/supabase-js";
import type { LocalDatabase } from "../db/database";
import type { texts } from "../texts";

export type SignInProblem = keyof typeof texts.account.problems;

/** Answers what went wrong, or nothing. What was logged before signing in stays. */
export async function signIn(
  db: LocalDatabase,
  { auth }: SupabaseClient,
  email: string,
  password: string,
): Promise<SignInProblem | undefined> {
  const { data, error } = await auth.signInWithPassword({ email, password });
  if (error) {
    if (isAuthRetryableFetchError(error)) return "unreachable";
    const isWrong =
      isAuthApiError(error) && error.code === "invalid_credentials";
    return isWrong ? "wrong" : "unknown";
  }

  const { id } = data.user;
  const isTheirs = await db.transaction("rw", db.account, async () => {
    const owner = await db.account.toCollection().first();
    if (owner && owner.id !== id) return false;
    await db.account.put({ ...owner, id, email: data.user.email ?? email });
    return true;
  });
  if (isTheirs) return undefined;
  await auth.signOut({ scope: "local" });
  return "someone-else";
}

/** Leaves the phone empty, for whoever comes next. Works without signal. */
export async function signOut(
  db: LocalDatabase,
  { auth }: SupabaseClient,
): Promise<void> {
  // First, because without signal the other one can take a while.
  await db.transaction("rw", db.tables, () =>
    Promise.all(db.tables.map((table) => table.clear())),
  );
  await auth.signOut({ scope: "local" });
}

/** Whether the cloud asks for the password again. Being offline is not a reason. */
export async function isSessionExpired({
  auth,
}: SupabaseClient): Promise<boolean> {
  const { data, error } = await auth.getSession();
  return !data.session && !isAuthRetryableFetchError(error);
}

/** What would be lost by emptying the phone now. */
export function countNotInCloud(db: LocalDatabase): Promise<number> {
  return db.transaction("r", db.pending, db.photos, async () => {
    const pending = await db.pending.toArray();
    const rows = new Set(pending.map(({ id }) => id));
    const pictures = await db.photos
      .filter((photo) => !photo.deleted_at && !photo.uploaded_at)
      .primaryKeys();
    return new Set([...rows, ...pictures]).size;
  });
}
