import { chileanTime, type Row } from "@me-pico/domain";
import { useLiveQuery } from "dexie-react-hooks";
import { Link } from "react-router";
import { db } from "../db";
import { listTrips } from "../db/trips";
import { useInstallState } from "../install";
import { Screen } from "../Screen";
import { texts } from "../texts";

const dayName = new Intl.DateTimeFormat("es-CL", {
  timeZone: "America/Santiago",
  dateStyle: "full",
});

export function TripList() {
  const trips = useLiveQuery(() => listTrips(db));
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
          {trips.map((trip) => (
            <li key={trip.id}>
              <TripItem trip={trip} />
            </li>
          ))}
        </ul>
      )}
      {install !== "installed" && (
        <Link to="/ajustes" className="mt-4 btn-plain w-full">
          {texts.trips.install}
        </Link>
      )}
    </Screen>
  );
}

function TripItem({ trip }: { trip: Row<"trips"> }) {
  const start = chileanTime(new Date(trip.started_at));
  const hours = trip.ended_at
    ? texts.trips.span(start, chileanTime(new Date(trip.ended_at)))
    : start;
  const details = [
    hours,
    trip.technique,
    trip.had_bite ? texts.trips.bite : texts.trips.noBite,
  ];

  return (
    <Link to={`/salidas/${trip.id}`} className="block py-4">
      <span className="block text-xl font-bold first-letter:uppercase">
        {dayName.format(new Date(trip.started_at))}
      </span>
      <span className="block">{details.filter(Boolean).join(", ")}</span>
      {trip.notes && <span className="line-clamp-2">{trip.notes}</span>}
    </Link>
  );
}
