import { Link } from "react-router";
import type { NotInCloud } from "../db/notInCloud";
import { gearKinds } from "../gear/kinds";
import { syncNow } from "../sync/startSync";
import { useSyncPhase } from "../sync/status";
import { texts } from "../texts";
import { catchName, dayAndTime } from "../trips/format";

/** How much is left to upload, why, and what the cloud turned down. */
export function CloudStatus({
  notInCloud,
  syncedAt,
  canSync,
}: {
  notInCloud: NotInCloud[];
  syncedAt: string | undefined;
  canSync: boolean;
}) {
  const phase = useSyncPhase();
  const rejected = notInCloud.filter(({ error }) => error);
  const waiting = notInCloud.length - rejected.length;
  const why =
    phase === "offline" || phase === "sending" || phase === "retry"
      ? texts.account.phases[phase]
      : "";

  return (
    <div className="mt-2 space-y-2">
      <p role="status">
        {waiting > 0
          ? `${texts.account.missing(waiting)} ${why}`
          : rejected.length === 0 && texts.account.allInCloud}
      </p>
      {syncedAt && (
        <p>{texts.account.syncedAt(dayAndTime(new Date(syncedAt)))}</p>
      )}
      {rejected.length > 0 && (
        <div className="rounded-xl border-2 border-float bg-white p-4">
          <p className="font-bold">{texts.account.rejected(rejected.length)}</p>
          <ul>
            {rejected.map((item) => (
              <li key={item.row.id}>
                <Rejected item={item} />
              </li>
            ))}
          </ul>
          <p className="mt-4 text-base">{texts.account.rejectedHint}</p>
        </div>
      )}
      {canSync && (
        <button
          type="button"
          className="mt-2 btn-outline w-full"
          disabled={phase === "offline" || phase === "sending"}
          onClick={syncNow}
        >
          {texts.account.syncNow}
        </button>
      )}
    </div>
  );
}

function Rejected({ item }: { item: NotInCloud }) {
  const { name, path } = describe(item);
  const label = <span className="break-words">{name}</span>;
  return (
    <>
      {path && !item.row.deleted_at ? (
        <Link to={path} className="btn-plain px-0">
          {label}
        </Link>
      ) : (
        <span className="block py-3 font-bold">{label}</span>
      )}
      <span className="-mt-2 block text-base">
        {texts.account.reason(item.error ?? "")}
      </span>
    </>
  );
}

/** What the person calls it, and where it is corrected. */
function describe(item: NotInCloud): { name: string; path?: string } {
  const { table, row } = item;
  switch (table) {
    case "trips":
      return {
        name: texts.account.rejectedTrip(row.code),
        path: `/salidas/${row.id}/editar`,
      };
    case "catches":
      return {
        name: catchName(row),
        path: `/salidas/${row.trip_id}/capturas/${row.id}`,
      };
    case "photos":
      return {
        name: texts.account.rejectedPhoto(row.original_name),
        ...(row.spot_id && { path: `/spots/${row.spot_id}` }),
      };
    case "spots":
      return { name: row.name, path: `/spots/${row.id}/editar` };
    case "setups":
      return { name: row.name, path: `/equipo/combos/${row.id}` };
    default: {
      const kind = gearKinds.find(
        (kind) =>
          kind.table === table &&
          (table !== "gear_lines" || kind.role === row.role),
      );
      return {
        name: row.name,
        ...(kind && { path: `/equipo/${kind.slug}/${row.id}` }),
      };
    }
  }
}
