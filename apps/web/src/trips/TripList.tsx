import { useLiveQuery } from "dexie-react-hooks";
import { Link } from "react-router";
import { CloudNotice } from "../account/CloudNotice";
import { db } from "../db";
import { tripsNotInCloud } from "../db/notInCloud";
import { listTripsWithCatches, type TripSummary } from "../db/trips";
import { useInstallState } from "../install";
import { Screen } from "../Screen";
import { texts } from "../texts";
import { catchName, longDay, tripHours } from "./format";

export function TripList() {
  const trips = useLiveQuery(() => listTripsWithCatches(db));
  const notInCloud = useLiveQuery(() => tripsNotInCloud(db));
  const install = useInstallState();

  return (
    <Screen title={texts.nav.trips}>
      {trips?.length === 0 && (
        <p className="mb-6 text-2xl leading-snug font-semibold">
          {texts.trips.empty}
        </p>
      )}
      <Link to="/salidas/nueva" className="btn w-full">
        {texts.trips.add}
      </Link>
      {trips && trips.length > 0 && (
        <ul className="mt-6 divide-y-2 divide-mist">
          {trips.map(({ trip, catches, spot }) => (
            <li key={trip.id}>
              <TripItem
                trip={trip}
                catches={catches}
                spot={spot}
                isNotInCloud={notInCloud?.has(trip.id)}
              />
            </li>
          ))}
        </ul>
      )}
      <CloudNotice />
      {install !== "installed" && (
        <Link to="/ajustes" className="mt-4 btn-plain w-full">
          {texts.trips.install}
        </Link>
      )}
    </Screen>
  );
}

/** Leave the spot out where it is already known. */
export function TripItem({
  trip,
  catches,
  spot,
  isNotInCloud,
}: Omit<TripSummary, "spot"> &
  Partial<TripSummary> & { isNotInCloud?: boolean | undefined }) {
  const bite = trip.had_bite ? texts.trips.bite : texts.trips.noBite;
  const details = [
    tripHours(trip),
    trip.technique,
    catches.length === 0 && bite,
  ];

  return (
    <Link to={`/salidas/${trip.id}`} className="block py-4">
      <span className="block text-xl font-bold first-letter:uppercase">
        {longDay(trip.started_at)}
      </span>
      {spot && <span className="block">{spot.name}</span>}
      <span className="block">{details.filter(Boolean).join(", ")}</span>
      {catches.length > 0 && (
        <span className="block font-bold">
          {catches.map(catchName).join(", ")}
        </span>
      )}
      {trip.notes && <span className="line-clamp-2">{trip.notes}</span>}
      {isNotInCloud && (
        <span className="block text-base italic">
          {texts.account.notInCloud}
        </span>
      )}
    </Link>
  );
}
