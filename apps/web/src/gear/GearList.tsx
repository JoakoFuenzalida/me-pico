import { useLiveQuery } from "dexie-react-hooks";
import { Link } from "react-router";
import { db } from "../db";
import { listGear } from "../db/gear";
import { Screen } from "../Screen";
import { texts } from "../texts";
import { gearKinds } from "./kinds";

export function GearList() {
  const gear = useLiveQuery(() =>
    Promise.all(
      gearKinds.map(async (kind) => ({
        kind,
        items: await listGear(db, kind),
      })),
    ),
  );

  return (
    <Screen title={texts.nav.gear}>
      {gear?.every(({ items }) => items.length === 0) && (
        <p className="mb-6 text-2xl leading-snug font-semibold">
          {texts.gear.empty}
        </p>
      )}
      <div className="space-y-8">
        {gear?.map(({ kind, items }) => (
          <section key={kind.slug} aria-labelledby={kind.slug}>
            <h2 id={kind.slug} className="text-2xl font-bold">
              {kind.texts.title}
            </h2>
            {items.length > 0 && (
              <ul className="divide-y-2 divide-mist">
                {items.map((item) => (
                  <li key={item.id}>
                    <Link
                      to={`/equipo/${kind.slug}/${item.id}`}
                      className="block min-h-13 py-3"
                    >
                      <span className="block text-xl font-bold">
                        {item.name}
                      </span>
                      <span className="block first-letter:uppercase">
                        {kind.describe(item)}
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
            <Link
              to={`/equipo/${kind.slug}/nuevo`}
              className="mt-2 btn-outline w-full"
            >
              {kind.texts.add}
            </Link>
          </section>
        ))}
      </div>
    </Screen>
  );
}
