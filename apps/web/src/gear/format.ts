import { suggestDrag, type Row } from "@me-pico/domain";
import type { SetupWithGear } from "../db/setups";
import { texts } from "../texts";

const number = new Intl.NumberFormat("es-CL", { useGrouping: false });
const list = new Intl.ListFormat("es-CL");
const format = (value: number) => number.format(value);

const withUnit = (value: number | null, unit: string) =>
  value !== null && `${format(value)} ${unit}`;

const join = (parts: (string | false | null)[]) =>
  parts.filter(Boolean).join(", ");

export function describeRod(rod: Row<"gear_rods">): string {
  return join([withUnit(rod.length_cm, "cm"), lureRange(rod)]);
}

function lureRange({ lure_min_g: min, lure_max_g: max }: Row<"gear_rods">) {
  if (max === null)
    return min === null ? texts.gear.noRange : texts.gear.from(format(min));
  return min === null
    ? texts.gear.upTo(format(max))
    : texts.gear.range(format(min), format(max));
}

export function describeReel(reel: Row<"gear_reels">): string {
  return join([
    reel.size !== null && texts.gear.reelSize(format(reel.size)),
    reel.gear_ratio,
    reel.max_drag_kg !== null && texts.gear.drag(format(reel.max_drag_kg)),
  ]);
}

export function describeLine(line: Row<"gear_lines">): string {
  return join([
    line.material && texts.gear.materials[line.material],
    withUnit(line.diameter_mm, "mm"),
    line.pe_rating !== null && `PE ${format(line.pe_rating)}`,
    strength(line),
  ]);
}

function strength({ rated_kg: rated, trusted_kg: trusted }: Row<"gear_lines">) {
  if (rated !== null && trusted !== null)
    return texts.gear.trusted(format(trusted), format(rated));
  return withUnit(trusted ?? rated, "kg") || texts.gear.noStrength;
}

export function describeLure(lure: Row<"gear_lures">): string {
  return join([
    lure.kind && texts.gear.lureKinds[lure.kind],
    lure.brand,
    withUnit(lure.weight_g, "g"),
    withUnit(lure.length_cm, "cm"),
    lure.color,
  ]);
}

/** Its pieces, in the order of the logbook: rod, reel, line and leader. */
export function describeSetup(found: SetupWithGear): string {
  const { rod, reel, line, leader } = found;
  return (
    [rod, reel, line, leader]
      .flatMap((piece) => piece?.name ?? [])
      .join(", ") || texts.setups.noPieces
  );
}

/** The suggested drag in kilos, or null, and where it comes from or what it needs. */
export function describeDrag(found: SetupWithGear): {
  kg: string | null;
  why: string;
} {
  const advice = suggestDrag(found);
  if (advice.status === "unknown") {
    const missing = advice.missing.map((key) => texts.setups.dragMissing[key]);
    return { kg: null, why: texts.setups.dragUnknown(list.format(missing)) };
  }
  // Rounded down: a little less drag is the safe side.
  const kg = texts.setups.dragKg(format(Math.floor(advice.kg * 100) / 100));
  const why = [
    texts.setups.dragLimit[advice.limit],
    !advice.reelKnown && texts.setups.dragNoReel,
  ];
  return { kg, why: why.filter(Boolean).join(" ") };
}
