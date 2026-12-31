import { execFileSync } from "node:child_process";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";

/** The local Supabase, as `supabase start` left it. Its keys are the same for everyone. */
interface Local {
  API_URL: string;
  PUBLISHABLE_KEY: string;
  SECRET_KEY: string;
}

const local = JSON.parse(
  execFileSync("pnpm", ["exec", "supabase", "status", "-o", "json"], {
    encoding: "utf8",
    stdio: ["ignore", "pipe", "ignore"],
  }),
) as Local;

const connect = (key: string) =>
  createClient(local.API_URL, key, { auth: { persistSession: false } });

export const admin = connect(local.SECRET_KEY);

/** Someone without an account. */
export const stranger = () => connect(local.PUBLISHABLE_KEY);

export interface Person {
  id: string;
  cloud: SupabaseClient;
}

/** A new account, signed in as the app would. */
export async function addPerson(): Promise<Person> {
  const email = `${crypto.randomUUID()}@example.com`;
  const password = crypto.randomUUID();
  const created = await admin.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
  });
  if (created.error) throw created.error;
  const cloud = stranger();
  const { error } = await cloud.auth.signInWithPassword({ email, password });
  if (error) throw error;
  return { id: created.data.user.id, cloud };
}
