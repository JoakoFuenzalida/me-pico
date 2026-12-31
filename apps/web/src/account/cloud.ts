import { createClient } from "@supabase/supabase-js";

const { VITE_SUPABASE_URL: url, VITE_SUPABASE_PUBLISHABLE_KEY: key } =
  import.meta.env;

/** Only for accounts and the sync: screens read and write in `db`. Missing if not configured. */
export const cloud =
  url && key
    ? createClient(url, key, { global: { fetch: fetchInTime } })
    : undefined;

/** With a weak signal a request can hang for minutes. This is enough for a photo. */
function fetchInTime(input: RequestInfo | URL, init?: RequestInit) {
  const signal = init?.signal ?? AbortSignal.timeout(60_000);
  return fetch(input, { ...init, signal });
}
