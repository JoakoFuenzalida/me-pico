import { useLiveQuery } from "dexie-react-hooks";
import type { ReactNode } from "react";
import { Link } from "react-router";
import { db } from "../db";
import { listGear } from "../db/gear";
import { listSetups, type SetupWithGear } from "../db/setups";
import { Screen } from "../Screen";
import { texts } from "../texts";
import { describeDrag, describeSetup } from "./format";
import { gearKinds } from "./kinds";

async function listAll() {
  return {
    setups: await listSetups(db),
    gear: await Promise.all(
      gearKinds.map(async (kind) => ({
        kind,
        items: await listGear(db, kind),
      })),
    ),
  };
}

export function GearList() {
  const all = useLiveQuery(listAll);
  if (!all) return <Screen title={texts.nav.gear}>{null}</Screen>;
  const { setups, gear } = all;
  const isEmpty = gear.every(({ items }) => items.length === 0);

  return (
    <Screen title={texts.nav.gear}>
      {isEmpty && (
        <p className="mb-6 text-2xl leading-snug font-semibold">
          {texts.gear.empty}
        </p>
      )}
      <div className="space-y-8">
        {/* Without pieces there is nothing to put together. */}
        {(!isEmpty || setups.length > 0) && <Setups setups={setups} />}
        {gear.map(({ kind, items }) => (
          <Section
            key={kind.slug}
            slug={kind.slug}
            title={kind.texts.title}
            add={kind.texts.add}
          >
            <Items
              items={items.map((item) => ({
                to: `/equipo/${kind.slug}/${item.id}`,
                name: item.name,
                details: kind.describe(item),
              }))}
            />
          </Section>
        ))}
      </div>
    </Screen>
  );
}

function Setups({ setups }: { setups: SetupWithGear[] }) {
  const toItem = (found: SetupWithGear) => ({
    to: `/equipo/combos/${found.setup.id}`,
    name: found.setup.name,
    details: describeSetup(found),
    drag: describeDrag(found).kg,
  });
  const archived = setups.filter(({ setup }) => setup.archived_at !== null);
  const active = setups.filter(({ setup }) => setup.archived_at === null);

  return (
    <Section
      slug="combos"
      title={texts.setups.title}
      add={texts.setups.add}
      after={
        archived.length > 0 && (
          <details className="mt-2">
            <summary className="flex min-h-13 items-center font-bold underline underline-offset-4">
              {texts.setups.archived(archived.length.toString())}
            </summary>
            <Items items={archived.map(toItem)} />
          </details>
        )
      }
    >
      <Items items={active.map(toItem)} />
    </Section>
  );
}

function Section({
  slug,
  title,
  add,
  children,
  after,
}: {
  slug: string;
  title: string;
  add: string;
  children: ReactNode;
  after?: ReactNode;
}) {
  return (
    <section aria-labelledby={slug}>
      <h2 id={slug} className="text-2xl font-bold">
        {title}
      </h2>
      {children}
      <Link to={`/equipo/${slug}/nuevo`} className="mt-2 btn-outline w-full">
        {add}
      </Link>
      {after}
    </section>
  );
}

function Items({
  items,
}: {
  items: {
    to: string;
    name: string;
    details: string;
    drag?: string | null;
  }[];
}) {
  if (items.length === 0) return null;
  return (
    <ul className="divide-y-2 divide-mist">
      {items.map(({ to, name, details, drag }) => (
        <li key={to}>
          <Link to={to} className="block min-h-13 py-3">
            <span className="block text-xl font-bold">{name}</span>
            <span className="block first-letter:uppercase">{details}</span>
            {drag && (
              <span className="block">
                {texts.setups.drag}: {drag}
              </span>
            )}
          </Link>
        </li>
      ))}
    </ul>
  );
}
