import { chileanTime } from "@me-pico/domain";
import { useLiveQuery } from "dexie-react-hooks";
import { Link, useParams } from "react-router";
import { db } from "../db";
import { findTripWithCatches } from "../db/trips";
import { NotFound } from "../NotFound";
import { Screen } from "../Screen";
import { texts } from "../texts";
import { Ficha } from "./Ficha";
import { SavedPhoto } from "../photos/Photo";
import { catchName, catchSize, longDay, tripHours } from "./format";

export function TripPage() {
  const { id = "" } = useParams();
  const found = useLiveQuery(() => findTripWithCatches(db, id), [id]);

  if (found === undefined) return null;
  if (found === null) return <NotFound />;
  const { trip, catches, photos, spot, gear } = found;
  const bite = trip.had_bite ? texts.trips.bite : texts.trips.noBite;

  return (
    <Screen title={texts.trip.title}>
      <p className="text-xl font-bold first-letter:uppercase">
        {longDay(trip.started_at)}
      </p>
      {spot?.deleted_at === null && (
        <Link
          to={`/spots/${spot.id}`}
          className="flex min-h-13 items-center font-bold underline"
        >
          {spot.name}
        </Link>
      )}
      {spot?.deleted_at && <p className="font-bold">{spot.name}</p>}
      <p>
        {[tripHours(trip), trip.technique, bite].filter(Boolean).join(", ")}
      </p>
      {catches.length > 0 && trip.notes && (
        <p className="mt-2 break-words whitespace-pre-line">{trip.notes}</p>
      )}
      <Link to={`/salidas/${id}/capturas/nueva`} className="mt-6 btn w-full">
        {texts.catches.add}
      </Link>
      <Link to={`/salidas/${id}/editar`} className="mt-2 btn-plain w-full">
        {texts.trip.edit}
      </Link>

      <h2 className="mt-8 mb-2 text-2xl font-bold">
        {catches.length > 0 ? texts.catches.title : texts.ficha.title}
      </h2>
      {catches.length === 0 && (
        <div className="rounded-2xl bg-mist p-5">
          <Ficha trip={trip} fish={null} spot={spot} gear={gear} />
        </div>
      )}
      <div className="space-y-3">
        {catches.map((fish) => (
          // A single catch is already open: there is nothing to choose.
          <details
            key={fish.id}
            open={catches.length === 1}
            className="rounded-2xl bg-mist"
          >
            <summary className="p-5">
              <span className="text-xl font-bold">{catchName(fish)}</span>
              <span className="block">
                {[chileanTime(new Date(fish.caught_at)), catchSize(fish)]
                  .filter(Boolean)
                  .join(", ")}
              </span>
            </summary>
            <div className="px-5 pb-3">
              <SavedPhoto
                id={photos.get(fish.id)?.id}
                alt={texts.catches.photoOf(catchName(fish))}
                className="mb-4"
              />
              <Ficha
                trip={trip}
                fish={fish}
                spot={spot}
                gear={gear}
                photo={photos.get(fish.id)}
              />
              <Link
                to={`/salidas/${id}/capturas/${fish.id}`}
                className="mt-2 btn-plain w-full"
              >
                {texts.catches.editTitle}
              </Link>
            </div>
          </details>
        ))}
      </div>
    </Screen>
  );
}
