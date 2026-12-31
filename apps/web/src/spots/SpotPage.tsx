import { countResults, type Row } from "@me-pico/domain";
import { useLiveQuery } from "dexie-react-hooks";
import { useMemo } from "react";
import { Link, useParams } from "react-router";
import { db } from "../db";
import { findSpotPage } from "../db/spots";
import type { TripWithCatches } from "../db/trips";
import { SpotMap } from "../map";
import { NotFound } from "../NotFound";
import { Screen } from "../Screen";
import { texts } from "../texts";
import { TripItem } from "../trips/TripList";
import { SpotPhotos } from "./SpotPhotos";

export function SpotPage() {
  const { id = "" } = useParams();
  const found = useLiveQuery(() => findSpotPage(db, id), [id]);

  if (found === undefined) return null;
  if (found === null) return <NotFound />;
  const { spot, trips, photos } = found;

  return (
    <Screen title={spot.name}>
      {spot.kind && (
        <p className="text-xl font-bold">{texts.spots.kinds[spot.kind]}</p>
      )}
      {spot.notes && (
        <p className="mt-2 break-words whitespace-pre-line">{spot.notes}</p>
      )}
      <Link to={`/spots/${id}/editar`} className="mt-4 btn-outline w-full">
        {texts.spots.editTitle}
      </Link>

      <h2 className="mt-8 mb-2 text-2xl font-bold">{texts.spots.trips}</h2>
      <History trips={trips} />

      <h2 className="mt-8 mb-3 text-2xl font-bold">{texts.spots.photos}</h2>
      <SpotPhotos spot={spot} photos={photos} />

      <h2 className="mt-8 mb-3 text-2xl font-bold">{texts.spots.where}</h2>
      <Where spot={spot} />
    </Screen>
  );
}

function History({ trips }: { trips: Omit<TripWithCatches, "photos">[] }) {
  if (trips.length === 0) return <p>{texts.spots.noTrips}</p>;
  const results = countResults(
    trips.map(({ trip, catches }) => ({
      had_bite: trip.had_bite,
      catches: catches.length,
    })),
  );
  return (
    <>
      <p>{texts.spots.results(results)}</p>
      <ul className="mt-2 divide-y-2 divide-mist">
        {trips.map(({ trip, catches }) => (
          <li key={trip.id}>
            <TripItem trip={trip} catches={catches} />
          </li>
        ))}
      </ul>
    </>
  );
}

/** Any change in the page, such as a new photo, leaves the map as the person had it. */
function Where({ spot }: { spot: Row<"spots"> }) {
  const { id, edited_at } = spot;
  const spots = useMemo(() => [spot], [id, edited_at]);
  return <SpotMap spots={spots} />;
}
