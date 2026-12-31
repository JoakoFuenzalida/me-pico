import { useLiveQuery } from "dexie-react-hooks";
import { Link } from "react-router";
import { db } from "../db";
import { listNotInCloud } from "../db/notInCloud";
import { useSyncPhase } from "../sync/status";
import { texts } from "../texts";

/** Only when something does not go up by itself in a moment. The details are in settings. */
export function CloudNotice() {
  const phase = useSyncPhase();
  const items = useLiveQuery(async () =>
    (await db.account.count()) > 0 ? listNotInCloud(db) : undefined,
  );
  if (!items) return null;

  const isStuck = phase === "offline" || phase === "retry";
  const notice =
    phase === "signed-out"
      ? texts.account.signInAgain
      : items.some(({ error }) => error)
        ? texts.account.seeRejected
        : isStuck && items.length > 0 && texts.account.missing(items.length);
  return (
    notice && (
      <Link to="/ajustes" className="mt-4 btn-plain w-full text-center">
        {notice}
      </Link>
    )
  );
}
