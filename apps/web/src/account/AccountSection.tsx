import type { SupabaseClient } from "@supabase/supabase-js";
import { useLiveQuery } from "dexie-react-hooks";
import { useEffect, useState } from "react";
import { db } from "../db";
import type { Account } from "../db/database";
import { listNotInCloud, type NotInCloud } from "../db/notInCloud";
import { DeleteButton, readForm } from "../form";
import { texts } from "../texts";
import {
  isSessionExpired,
  signIn,
  signOut,
  type SignInProblem,
} from "./account";
import { cloud } from "./cloud";
import { CloudStatus } from "./CloudStatus";

export function AccountSection() {
  const state = useLiveQuery(async () => ({
    account: await db.account.toCollection().first(),
    notInCloud: await listNotInCloud(db),
  }));
  if (!cloud || !state) return null;

  return (
    <section className="rounded-2xl bg-mist p-5">
      <h2 className="mb-2 text-xl font-bold">{texts.account.title}</h2>
      {state.account ? (
        <SignedIn
          cloud={cloud}
          account={state.account}
          notInCloud={state.notInCloud}
        />
      ) : (
        <>
          <p className="mb-4">{texts.account.why}</p>
          <SignInForm cloud={cloud} />
        </>
      )}
    </section>
  );
}

function SignedIn({
  cloud,
  account,
  notInCloud,
}: {
  cloud: SupabaseClient;
  account: Account;
  notInCloud: NotInCloud[];
}) {
  const [isExpired, setIsExpired] = useSessionExpired(cloud);

  return (
    <>
      <p className="break-words">{texts.account.signedInAs(account.email)}</p>
      <CloudStatus
        notInCloud={notInCloud}
        syncedAt={account.synced_at}
        canSync={!isExpired}
      />
      {isExpired && (
        <div className="mt-4">
          <p className="mb-4 font-bold">{texts.account.expired}</p>
          <SignInForm
            cloud={cloud}
            email={account.email}
            onSignedIn={() => {
              setIsExpired(false);
            }}
          />
        </div>
      )}
      <DeleteButton
        label={texts.account.signOut}
        question={
          notInCloud.length > 0
            ? texts.account.confirmLoss(notInCloud.length)
            : texts.account.confirmSignOut
        }
        onConfirm={() => signOut(db, cloud)}
      />
    </>
  );
}

function useSessionExpired(cloud: SupabaseClient) {
  const [isExpired, setIsExpired] = useState(false);

  useEffect(() => {
    let isCurrent = true;
    const check = async () => {
      const answer = await isSessionExpired(cloud);
      if (isCurrent) setIsExpired(answer);
    };
    void check();
    const { data } = cloud.auth.onAuthStateChange((event) => {
      if (event === "SIGNED_OUT") setIsExpired(true);
    });
    return () => {
      isCurrent = false;
      data.subscription.unsubscribe();
    };
  }, [cloud]);

  return [isExpired, setIsExpired] as const;
}

function SignInForm({
  cloud,
  email,
  onSignedIn,
}: {
  cloud: SupabaseClient;
  email?: string;
  onSignedIn?: () => void;
}) {
  const [problem, setProblem] = useState<SignInProblem>();
  const [isBusy, setIsBusy] = useState(false);

  return (
    <form
      className="space-y-4"
      onSubmit={(event) => {
        event.preventDefault();
        const read = readForm(event);
        // Not read(): a space may be part of the password.
        const password = new FormData(event.currentTarget).get(
          "password",
        ) as string;
        setIsBusy(true);
        setProblem(undefined);
        void signIn(db, cloud, read("email"), password)
          .catch((): SignInProblem => "unknown")
          .then((problem) => {
            setProblem(problem);
            if (!problem) onSignedIn?.();
          })
          .finally(() => {
            setIsBusy(false);
          });
      }}
    >
      <label className="block font-bold">
        {texts.account.email}
        <input
          name="email"
          type="email"
          required
          autoComplete="username"
          defaultValue={email}
          className="mt-1 field font-normal"
        />
      </label>
      <label className="block font-bold">
        {texts.account.password}
        <input
          name="password"
          type="password"
          required
          autoComplete="current-password"
          className="mt-1 field font-normal"
        />
      </label>
      {problem && (
        <p
          role="alert"
          className="rounded-xl border-2 border-float bg-white p-4"
        >
          {texts.account.problems[problem]}
        </p>
      )}
      <button type="submit" className="btn w-full" disabled={isBusy}>
        {isBusy ? texts.account.signingIn : texts.account.signIn}
      </button>
    </form>
  );
}
