import "fake-indexeddb/auto";
import type { SupabaseClient } from "@supabase/supabase-js";
import { phone, type Person } from "../../../../supabase/tests/cloud";
import { signIn } from "../account/account";
import { openDatabase, type LocalDatabase } from "../db/database";

type Send = () => Promise<Response>;

export interface TestPhone {
  db: LocalDatabase;
  cloud: SupabaseClient;
  /** What happens to the next requests for rows or photos. Each one is used once. */
  network: ((send: Send) => Promise<Response>)[];
  /** How many of those it made. */
  requests: number;
}

/** A phone with the person already signed in, against the local Supabase. */
export async function openPhone(person: Person): Promise<TestPhone> {
  const { cloud } = phone((input, init) => {
    const send = () => fetch(input, init);
    const url = input instanceof Request ? input.url : input.toString();
    if (!/\/(rest|storage)\//.test(url)) return send();
    opened.requests += 1;
    return (opened.network.shift() ?? passes)(send);
  });
  const db = openDatabase(crypto.randomUUID());
  const opened: TestPhone = { db, cloud, network: [], requests: 0 };
  await signIn(db, cloud, person.email, person.password);
  return opened;
}

export const passes = (send: Send) => send();
export const neverLeaves = () =>
  Promise.reject<Response>(new TypeError("Failed to fetch"));
/** It gets there, but the answer does not come back. */
export const answerLost = async (send: Send): Promise<Response> => {
  await send();
  return neverLeaves();
};
