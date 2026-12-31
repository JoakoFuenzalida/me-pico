import { chileanTime, speciesCatalog, type Row } from "@me-pico/domain";
import { Link } from "react-router";
import { texts } from "../texts";

const number = new Intl.NumberFormat("es-CL");

function speciesName(fish: Row<"catches">): string {
  const known = speciesCatalog.find(({ id }) => id === fish.species_id);
  return known?.common_name ?? fish.species_other ?? fish.species_id ?? "";
}

function measure(
  value: number | null,
  unit: string,
  source: Row<"catches">["length_source"],
): string | null {
  if (value === null || source === null) return null;
  return `${number.format(value)} ${unit} (${texts.catches[source].toLowerCase()})`;
}

export function CatchList({ catches }: { catches: Row<"catches">[] }) {
  if (catches.length === 0) {
    return <p className="mb-4">{texts.catches.none}</p>;
  }
  return (
    <ul className="mb-4 divide-y-2 divide-mist">
      {catches.map((fish) => (
        <li key={fish.id}>
          <Link
            to={`/salidas/${fish.trip_id}/capturas/${fish.id}`}
            className="block py-4"
          >
            <span className="block text-xl font-bold">
              {fish.quantity > 1 && `${fish.quantity.toString()} × `}
              {speciesName(fish)}
            </span>
            <span className="block">
              {[
                chileanTime(new Date(fish.caught_at)),
                measure(fish.length_cm, "cm", fish.length_source),
                measure(fish.weight_g, "g", fish.weight_source),
                fish.released && texts.catches.wasReleased,
              ]
                .filter(Boolean)
                .join(", ")}
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
