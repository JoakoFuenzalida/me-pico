import { createClient } from "@supabase/supabase-js";

const { VITE_SUPABASE_URL: url, VITE_SUPABASE_PUBLISHABLE_KEY: key } =
  import.meta.env;

/** Only for accounts and the sync: screens read and write in `db`. Missing if not configured. */
export const cloud = url && key ? createClient(url, key) : undefined;
