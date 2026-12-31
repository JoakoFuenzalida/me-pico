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

const connect = (
  key: string,
  auth: object = { persistSession: false },
  fetch = globalThis.fetch,
) => createClient(local.API_URL, key, { auth, global: { fetch } });

export const admin = connect(local.SECRET_KEY);

/** Someone without an account. */
export const stranger = () => connect(local.PUBLISHABLE_KEY);

/** The app's own client, with the place where it keeps the session at hand. */
export function phone(fetch?: typeof globalThis.fetch) {
  const kept = new Map<string, string>();
  const storage = {
    getItem: (name: string) => kept.get(name) ?? null,
    setItem: (name: string, value: string) => void kept.set(name, value),
    removeItem: (name: string) => void kept.delete(name),
  };
  return { kept, cloud: connect(local.PUBLISHABLE_KEY, { storage }, fetch) };
}

export interface Person {
  id: string;
  email: string;
  password: string;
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
  return { id: created.data.user.id, email, password, cloud };
}
