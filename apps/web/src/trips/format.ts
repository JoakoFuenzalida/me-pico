import {
  chileanTime,
  speciesCatalog,
  type FichaField,
  type MeasureSource,
  type Row,
} from "@me-pico/domain";
import { texts } from "../texts";

const number = new Intl.NumberFormat("es-CL");
const fullDate = new Intl.DateTimeFormat("es-CL", {
  timeZone: "America/Santiago",
  dateStyle: "full",
});
const shortDate = new Intl.DateTimeFormat("es-CL", {
  timeZone: "America/Santiago",
  day: "2-digit",
  month: "2-digit",
  year: "numeric",
});

export function longDay(instant: string): string {
  return fullDate.format(new Date(instant));
}

export function dayAndTime(instant: Date): string {
  return `${shortDate.format(instant)}, ${chileanTime(instant)}`;
}

export function tripHours(trip: Row<"trips">): string {
  const start = chileanTime(new Date(trip.started_at));
  return trip.ended_at
    ? texts.trips.span(start, chileanTime(new Date(trip.ended_at)))
    : start;
}

function speciesName(fish: Row<"catches">): string {
  const known = speciesCatalog.find(({ id }) => id === fish.species_id);
  return known?.common_name ?? fish.species_other ?? fish.species_id ?? "";
}

/** "Jurel", or "3 × Jurel" for several logged together. */
export function catchName(fish: Row<"catches">): string {
  const name = speciesName(fish);
  return fish.quantity > 1 ? `${fish.quantity.toString()} × ${name}` : name;
}

/** "32,5 cm (medido), 400 g (estimado)", or empty. */
export function catchSize(fish: Row<"catches">): string {
  return [
    measure(fish.length_cm, "cm", fish.length_source),
    measure(fish.weight_g, "g", fish.weight_source),
  ]
    .filter(Boolean)
    .join(", ");
}

function measure(
  value: number | null,
  unit: string,
  source: MeasureSource | null,
): string {
  if (value === null || source === null) return "";
  return `${number.format(value)} ${unit} (${texts.catches[source].toLowerCase()})`;
}

const yesOrNo = (value: boolean) => (value ? texts.form.yes : texts.form.no);

/**
 * What each logbook field says. Empty when nobody wrote it down, and missing
 * when it is about a fish and there was none.
 */
export function fichaValues(
  trip: Row<"trips">,
  fish: Row<"catches"> | null,
  photo: Row<"photos"> | undefined,
  spot: Row<"spots"> | undefined,
): Partial<Record<FichaField, string>> {
  const when = fish?.caught_at ?? trip.started_at;
  return {
    code: trip.code,
    when: dayAndTime(new Date(when)),
    place: spot?.name ?? "",
    caught: yesOrNo(fish !== null),
    setup: "",
    lure: "",
    notes: (fish ?? trip).notes,
    ...(fish && {
      species: catchName(fish),
      size: catchSize(fish),
      released: yesOrNo(fish.released),
      photo: photo?.original_name ?? "",
    }),
  };
}
