import { useLiveQuery } from "dexie-react-hooks";
import { Link } from "react-router";
import { db } from "../db";
import { listSpots } from "../db/spots";
import { SpotMap } from "../map";
import { Screen } from "../Screen";
import { texts } from "../texts";

export function SpotList() {
  const spots = useLiveQuery(() => listSpots(db));

  return (
    <Screen title={texts.nav.spots}>
      {spots?.length === 0 && (
        <p className="mb-6 text-2xl leading-snug font-semibold">
          {texts.spots.empty}
        </p>
      )}
      <Link to="/spots/nuevo" className="btn w-full">
        {texts.spots.add}
      </Link>
      <p className="mt-3">{texts.spots.privacy}</p>
      {spots && spots.length > 0 && (
        <div className="mt-6">
          <SpotMap spots={spots} />
        </div>
      )}
      <Link to="/spots/mapa" className="mt-4 btn-plain w-full">
        {texts.zones.link}
      </Link>
      <ul className="mt-4 divide-y-2 divide-mist">
        {spots?.map((spot) => (
          <li key={spot.id}>
            <Link to={`/spots/${spot.id}`} className="block py-4">
              <span className="block text-xl font-bold">{spot.name}</span>
              {spot.kind && (
                <span className="block">{texts.spots.kinds[spot.kind]}</span>
              )}
              {spot.notes && <span className="line-clamp-2">{spot.notes}</span>}
            </Link>
          </li>
        ))}
      </ul>
    </Screen>
  );
}
