import { useLiveQuery } from "dexie-react-hooks";
import { db } from "../db";
import { deleteMapZone, listMapZones } from "../db/mapZones";
import { latestSpot, listSpots } from "../db/spots";
import { DeleteButton } from "../form";
import { ZoneSaver } from "../map";
import { Screen } from "../Screen";
import { texts } from "../texts";
import { shortDay } from "../trips/format";

const megabytes = new Intl.NumberFormat("es-CL", { maximumFractionDigits: 1 });

/** Areas of the map to see without signal. */
export function MapZones() {
  const zones = useLiveQuery(() => listMapZones(db));
  const spots = useLiveQuery(() => listSpots(db));
  if (!spots) return null;

  return (
    <Screen title={texts.zones.title}>
      <p className="mb-4">{texts.zones.how}</p>
      <ZoneSaver near={latestSpot(spots)} />
      {zones && zones.length > 0 && (
        <>
          <h2 className="mt-8 text-2xl font-bold">{texts.zones.list}</h2>
          <ul className="divide-y-2 divide-mist">
            {zones.map((zone) => (
              <li key={zone.id} className="py-4">
                <span className="block text-xl font-bold break-words">
                  {zone.name}
                </span>
                <span className="block">
                  {texts.zones.details(
                    megabytes.format(zone.bytes / 1024 / 1024),
                    shortDay(zone.saved_at),
                  )}
                </span>
                <DeleteButton
                  label={texts.zones.delete(zone.name)}
                  question={texts.zones.confirmDelete}
                  onConfirm={() => deleteMapZone(db, zone.id)}
                />
              </li>
            ))}
          </ul>
        </>
      )}
    </Screen>
  );
}
